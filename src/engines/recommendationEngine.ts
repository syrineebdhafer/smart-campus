import {
  activityCategory,
  needCategory,
  needShare,
  weights,
} from '../data/recommendationConfig'
import { campusNetwork, type Network, type Route } from './navigationEngine'
import { distancePoints } from '../data/campusGraph'
import type { NavigationId } from './navigationEvents'
import type { Facts } from './contextReasoning'
import type { Mode, Preferences } from '../types/campus'
import type { EventEntry } from './adaptationEngine'

export const eligibilityLabels = {
  now: 'Visite possible',
  later: 'Ouverture ultérieure',
  unavailable: 'Service indisponible',
  unknown: 'À confirmer',
  unrelated: 'Hors besoin',
  inaccessible: 'Accès incompatible',
} as const
type Eligibility = keyof typeof eligibilityLabels
type Criterion = keyof typeof weights
export const criterionLabels: Record<Criterion, string> = {
  relevance: 'Besoin et activité',
  proximity: 'Proximité sur le campus',
  hours: 'Horaires',
  crowd: 'Affluence favorable',
  preference: 'Service favori',
}
interface Evidence {
  key: Criterion
  value: number | null
  data: string
}
export function scoreEvidence(evidence: Evidence[]) {
  const total = evidence.reduce(
    (sum, item) => sum + (item.value === null ? 0 : weights[item.key]),
    0,
  )
  const criteria = evidence.map((item) => ({
    ...item,
    weight: item.value === null ? 0 : (weights[item.key] / total) * 100,
  }))
  const score = total
    ? criteria.reduce(
        (sum, item) => sum + ((item.value ?? 0) * item.weight) / 100,
        0,
      )
    : null
  return { score, criteria, partial: total < 100 }
}
function evaluate(
  f: Facts,
  s: Facts['services'][number],
  p: Preferences,
  route: Route,
) {
  const need = f.need ? needCategory[f.need] : null
  const activity = f.activity ? activityCategory[f.activity] : null
  const matchNeed = need === s.category,
    matchActivity = activity === s.category
  const relevant = f.need ? matchNeed : activity ? matchActivity : null
  const relevance = f.need
    ? (matchNeed ? 1 : 0) * (activity ? needShare : 1) * 100 +
      (activity && matchActivity ? (1 - needShare) * 100 : 0)
    : activity
      ? Number(matchActivity) * 100
      : null
  const available = s.state === 'Ouvert'
  let eligibility: Eligibility
  if (relevant === false) eligibility = 'unrelated'
  else if (relevant === null) eligibility = 'unknown'
  else if (
    route.status === 'unreachable' ||
    route.status === 'invalid' ||
    (p.stepFreeRequired && s.stepFree === false)
  )
    eligibility = 'inaccessible'
  else if (s.state === 'Fermé') eligibility = 'later'
  else if (s.state === 'Indisponible') eligibility = 'unavailable'
  else if (!available || (p.stepFreeRequired && s.stepFree === null))
    eligibility = 'unknown'
  else eligibility = 'now'
  const evidence: Evidence[] = [
    {
      key: 'relevance',
      value: relevance,
      data:
        (f.need ?? 'Besoin non renseigné') +
        ' · ' +
        (f.activity ?? 'Activité non renseignée') +
        ' · ' +
        s.category,
    },
    {
      key: 'proximity',
      value: route.meters === null ? null : distancePoints(route.meters),
      data:
        route.meters === null
          ? route.reason
          : route.meters + ' m fictifs par les passages autorisés',
    },
    {
      key: 'hours',
      value: s.scheduled === null ? null : Number(s.scheduled) * 100,
      data:
        s.scheduled === null
          ? 'Horaire non déterminé'
          : s.scheduled
            ? 'Dans la plage d’ouverture'
            : 'Hors plage d’ouverture',
    },
    {
      key: 'crowd',
      value: s.crowd === null ? null : 100 - s.crowd,
      data:
        s.crowd === null
          ? 'Affluence inconnue'
          : s.crowd + ' % d’affluence simulée',
    },
    {
      key: 'preference',
      value: p.favoriteId ? Number(p.favoriteId === s.id) * 100 : null,
      data: p.favoriteId
        ? p.favoriteId === s.id
          ? 'Service favori déclaré'
          : 'Autre service que le favori'
        : 'Aucun favori déclaré',
    },
  ]
  const access = p.stepFreeRequired
    ? s.stepFree === null
      ? 'Accès sans marches non documenté'
      : s.stepFree
        ? 'Accès sans marches prévu au catalogue fictif'
        : 'Accès sans marches incompatible'
    : null
  const reasons: Record<Eligibility, string> = {
    now:
      'Visite compatible avec votre ' +
      (f.need ? 'besoin' : 'activité') +
      ' « ' +
      (f.need ?? f.activity) +
      ' ». Ouverture confirmée.' +
      (s.proximity ? ' ' + s.proximity + ' sur le plan du campus.' : ''),
    unrelated: 'Ce service ne répond pas au besoin ou à l’activité retenue.',
    later:
      'Service fermé. Prochaine ouverture prévue · ' +
      (s.next ?? 'inconnue') +
      '.',
    unavailable: 'Service indisponible. Le rétablissement est inconnu.',
    unknown:
      relevant === null
        ? 'Renseignez un besoin ou une activité pour établir la pertinence.'
        : 'Une visite immédiate demande une confirmation de disponibilité ou d’accès.',
    inaccessible:
      route.status === 'unreachable' || route.status === 'invalid'
        ? route.reason
        : 'L’accès demandé est incompatible avec ce service.',
  }
  const reason = reasons[eligibility]
  return {
    ...s,
    ...scoreEvidence(evidence),
    eligibility,
    access,
    reason:
      reason +
      (s.level === 'Élevée' ? ' La forte affluence réduit son intérêt.' : ''),
  }
}
export type Recommendation = ReturnType<typeof evaluate>
export function recommend(
  f: Facts,
  p: Preferences,
  network: Network = campusNetwork(f.origin, {
    stepFree: !!p.stepFreeRequired,
    closed: [],
  }),
) {
  const items = f.services.map((s) =>
    evaluate(
      f,
      s,
      { ...p, stepFreeRequired: network.constraints.stepFree },
      network.routes[s.id],
    ),
  )
  // En tête, les visites confirmées sans saturation connue. À égalité, l’identifiant est stable.
  const immediate = items
    .filter((s) => s.eligibility === 'now')
    .sort(
      (a, b) =>
        Number(a.level === 'Élevée') - Number(b.level === 'Élevée') ||
        (b.score ?? -1) - (a.score ?? -1) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    )
  return {
    need: f.need,
    items,
    best: immediate[0] ?? null,
    immediate,
    alternatives: immediate.slice(1),
  }
}
export type Ranking = ReturnType<typeof recommend>
export function alternativesFor(item: Recommendation, ranking: Ranking) {
  return ranking.immediate.filter(
    (s) =>
      s.id !== item.id &&
      (item.eligibility !== 'now' ||
        item.level !== 'Élevée' ||
        (s.crowd !== null && s.level !== 'Élevée')),
  )
}
export const recommendationEvents = {
  'REC-CHOIX': 'Service recommandé',
  'REC-RETRAIT': 'Service retiré',
  'REC-ALTERNATIVES': 'Alternatives disponibles',
  'REC-BESOIN': 'Priorité du besoin',
} as const
export type JournalEntry = Omit<EventEntry, 'rule'> & {
  rule: EventEntry['rule'] | keyof typeof recommendationEvents | NavigationId
}
export function rankingChanges(
  old: Ranking,
  next: Ranking,
  mode: Mode,
  timestamp: string,
  makeId: () => string,
) {
  const changes: JournalEntry[] = []
  function add(
    rule: keyof typeof recommendationEvents,
    before: string,
    after: string,
    reason: string,
  ) {
    changes.push({
      id: makeId(),
      rule,
      timestamp,
      mode,
      category: 'Recommandations',
      attribute: recommendationEvents[rule],
      before,
      input: after,
      previousResult: before,
      result: after,
      reason,
    })
  }
  if (old.best?.id !== next.best?.id)
    add(
      'REC-CHOIX',
      old.best?.name ?? 'Aucun',
      next.best?.name ?? 'Aucun',
      next.best?.reason ?? 'Aucune visite compatible confirmée.',
    )
  for (const prior of old.immediate) {
    const current = next.items.find((s) => s.id === prior.id)
    if (
      current &&
      ['later', 'unavailable', 'inaccessible', 'unknown'].includes(
        current.eligibility,
      )
    )
      add(
        'REC-RETRAIT',
        prior.name + ' · visite possible',
        current.name + ' · ' + eligibilityLabels[current.eligibility],
        current.reason,
      )
  }
  const names = (r: Ranking) =>
    r.alternatives.map((s) => s.name).join(', ') || 'Aucune'
  if (names(old) !== names(next))
    add(
      'REC-ALTERNATIVES',
      names(old),
      names(next),
      'La liste ordonnée des autres visites compatibles a changé.',
    )
  if (
    old.need !== next.need &&
    old.immediate.map((s) => s.id).join() !==
      next.immediate.map((s) => s.id).join()
  )
    add(
      'REC-BESOIN',
      old.need ?? 'Non renseigné',
      next.need ?? 'Non renseigné',
      'Le nouveau besoin modifie la sélection des services.',
    )
  return changes
}

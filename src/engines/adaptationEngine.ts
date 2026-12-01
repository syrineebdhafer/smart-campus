import { campusHoursLabel, thresholds } from '../data/adaptationConfig'
import type { Facts } from './contextReasoning'
import type { Mode, Theme } from '../types/campus'

export const rules = {
  R01: [
    'Lecture en faible lumière',
    'Apparence',
    80,
    'La luminosité est sous le seuil sombre.',
  ],
  R02: [
    'Lecture en pleine lumière',
    'Apparence',
    80,
    'La luminosité dépasse le seuil clair.',
  ],
  R03: [
    'Connexion interrompue',
    'Réseau',
    90,
    'La connexion est interrompue. Les fonctions locales restent accessibles.',
  ],
  R04: [
    'Connexion rétablie',
    'Réseau',
    90,
    'Le navigateur ou le scénario indique de nouveau une connexion active.',
  ],
  R05: [
    'Fermeture planifiée',
    'Services',
    100,
    'Le calendrier fictif du campus ou du service prévoit une fermeture.',
  ],
  R06: [
    'Service indisponible',
    'Services',
    95,
    'Le scénario signale une indisponibilité pendant les heures d’ouverture.',
  ],
  R07: [
    'Forte affluence',
    'Services',
    70,
    'L’affluence simulée dépasse le seuil d’alerte. Essayez un autre créneau.',
  ],
  R08: [
    'Proximité sur le campus',
    'Espace',
    50,
    'Le bâtiment simulé permet de comparer les zones du plan.',
  ],
  R09: [
    'Démarche administrative',
    'Priorités',
    65,
    'Le besoin déclaré ou simulé concerne un document administratif.',
  ],
  R10: [
    'Activité de révision',
    'Priorités',
    60,
    'Une activité d’études justifie de présenter les espaces de travail en premier.',
  ],
  R11: [
    'Accessibilité renforcée',
    'Accessibilité',
    100,
    'La préférence active demande une lecture et des interactions facilitées.',
  ],
  R12: [
    'Présentation compacte',
    'Disposition',
    70,
    'Le dispositif actif ou la fenêtre de consultation nécessite une disposition compacte.',
  ],
  R13: [
    'Campus fermé',
    'Campus',
    100,
    'Le calendrier fictif place la consultation hors des heures du campus.',
  ],
  R14: [
    'Information de secours',
    'Contexte',
    10,
    'Une information manque. L’interface indique la limite et conserve les consultations locales.',
  ],
  R15: [
    'Traçabilité des changements',
    'Journal',
    1,
    'Une décision visible a changé. Sa transition est conservée dans le journal de session.',
  ],
} as const
export type RuleId = keyof typeof rules
export interface Effect {
  rule: RuleId | null
  attribute: string
  input: string
  result: string
  reason: string
}
export interface EventEntry extends Effect {
  id: string
  rule: RuleId
  timestamp: string
  mode: Mode
  before: string
  previousResult: string
  category: string
}
export interface ServiceView {
  status: string
  next: string | null
  proximity: string | null
  visitAllowed: boolean
  crowdWarning: string | null
}
export interface View {
  services: Record<string, ServiceView>
  theme: Theme
  autoTheme: Theme
  offline: boolean
  accessible: boolean
  compact: boolean
  featured: string | null
  fallback: boolean
  effects: Record<string, Effect>
}
function effect(
  rule: RuleId | null,
  attribute: string,
  input: string,
  result: string,
  reason?: string,
): Effect {
  return {
    rule,
    attribute,
    input,
    result,
    reason: reason ?? (rule ? rules[rule][3] : 'Présentation standard.'),
  }
}
export function adapt(f: Facts, previous?: View): View {
  const e: Record<string, Effect> = {}
  const services: Record<string, ServiceView> = {}
  const system = f.systemTheme ?? 'light'
  const low = f.lighting === 'Sombre',
    high = f.lighting === 'Lumineux'
  const autoTheme =
    f.light === null
      ? system
      : low
        ? 'dark'
        : high
          ? 'light'
          : (previous?.autoTheme ?? system)
  const theme = f.manualTheme ?? autoTheme
  const tone = theme === 'dark' ? 'sombre' : 'clair'
  const themeRule = f.manualTheme
    ? null
    : f.light === null
      ? 'R14'
      : low
        ? 'R01'
        : high
          ? 'R02'
          : null
  e.theme = effect(
    themeRule,
    'Luminosité',
    f.light === null ? 'Non mesurée' : f.light + ' %',
    'Thème ' + tone,
    f.manualTheme
      ? 'Le choix manuel du profil est prioritaire.'
      : f.light === null
        ? 'Luminosité inconnue. ' +
          (f.systemTheme
            ? 'La préférence système est utilisée.'
            : 'Le thème clair sert de secours.')
        : !low && !high
          ? 'Entre les seuils, le dernier thème automatique est conservé.'
          : undefined,
  )
  const offline = f.online === false
  e.network = effect(
    offline ? 'R03' : f.online === null ? 'R14' : 'R04',
    'Connexion',
    offline ? 'Interrompue' : f.online === null ? 'Inconnue' : 'Active',
    offline
      ? 'Mode dégradé'
      : f.online === null
        ? 'État réseau inconnu'
        : 'Mode normal',
  )
  const accessible = f.accessibility !== null && f.accessibility !== 'Standard'
  e.access = effect(
    accessible ? 'R11' : null,
    'Accessibilité',
    f.accessibility ?? 'Non renseignée',
    accessible ? 'Lisibilité renforcée' : 'Lisibilité standard',
  )
  const compact =
    f.device === 'Mobile' ||
    (f.width !== null && f.width < thresholds.smallWidth)
  e.layout = effect(
    compact ? 'R12' : null,
    'Dispositif',
    f.device ?? 'Inconnu',
    compact ? 'Disposition compacte' : 'Disposition standard',
  )
  const administrative = f.need === 'Obtenir un document'
  const priorities: {
    rule: 'R09' | 'R10'
    category: string
    matches: boolean
  }[] = [
    { rule: 'R09', category: 'Administration', matches: administrative },
    { rule: 'R10', category: 'Études', matches: f.activity === 'Études' },
  ]
  const winner = priorities
    .filter((p) => p.matches)
    .sort((a, b) => rules[b.rule][2] - rules[a.rule][2])[0]
  const featured = winner?.category ?? null
  e.priority = effect(
    winner?.rule ?? null,
    'Priorité étudiante',
    (f.need ?? 'Besoin inconnu') + ' · ' + (f.activity ?? 'Activité inconnue'),
    featured ? 'Priorité · ' + featured : 'Ordre du catalogue',
  )
  e.location = effect(
    f.place ? 'R08' : null,
    'Localisation du campus',
    f.place ?? 'Inconnue',
    f.place ? 'Proximité depuis ' + f.place : 'Proximité inconnue',
  )
  e.campus = effect(
    f.campusOpen === false ? 'R13' : null,
    'Calendrier du campus',
    f.campusOpen === false ? 'Fermé' : f.campusOpen ? 'Ouvert' : 'Inconnu',
    f.campusOpen === false
      ? 'Campus fermé · ' + campusHoursLabel
      : 'Consultation du campus',
  )
  for (const s of f.services) {
    const rule =
      s.state === 'Fermé'
        ? 'R05'
        : s.state === 'Indisponible'
          ? 'R06'
          : s.state === 'Inconnu'
            ? 'R14'
            : null
    e['service-' + s.id] = effect(
      rule,
      s.name,
      s.state,
      s.next
        ? 'Fermeture · prochaine ouverture ' + s.next
        : s.state === 'Ouvert'
          ? 'Visite disponible'
          : s.state === 'Inconnu'
            ? 'Disponibilité non confirmée'
            : 'Visite indisponible',
    )
    const warn = s.state === 'Ouvert' && s.level === 'Élevée'
    services[s.id] = {
      status: s.state,
      next: s.next,
      proximity: s.proximity,
      visitAllowed: s.state === 'Ouvert',
      crowdWarning: warn
        ? 'Affluence de ' + s.crowd + ' % · essayez un autre créneau.'
        : null,
    }
    e['crowd-' + s.id] = effect(
      warn ? 'R07' : null,
      'Affluence · ' + s.name,
      s.crowd === null ? 'Inconnue' : s.crowd + ' %',
      warn
        ? 'Forte affluence · essayez un autre créneau'
        : 'Aucune alerte d’affluence',
    )
  }
  const fallback =
    f.light === null ||
    !f.place ||
    f.services.some((s) => s.state === 'Inconnu')
  e.fallback = effect(
    fallback ? 'R14' : null,
    'Données du contexte',
    fallback ? 'Partielles' : 'Renseignées',
    fallback
      ? 'Certaines observations sont indisponibles. Consultez leur source sur le tableau de bord.'
      : 'Contexte renseigné',
  )
  return {
    services,
    theme,
    autoTheme,
    offline,
    accessible,
    compact,
    featured,
    fallback,
    effects: e,
  }
}
// R15 compare uniquement des effets visibles. Les échantillons horaires et GPS sont exclus.
export function transitions(
  previous: View | undefined,
  next: View,
  mode: Mode,
  timestamp: string,
  makeId: () => string,
): EventEntry[] {
  const events: EventEntry[] = []
  for (const [slot, current] of Object.entries(next.effects)) {
    const old = previous?.effects[slot]
    if (old?.result === current.result) continue
    if (!old && (!current.rule || current.rule === 'R04')) continue
    const rule = current.rule ?? old?.rule
    if (!rule) continue
    events.push({
      ...current,
      rule,
      id: makeId(),
      timestamp,
      mode,
      before: old?.input ?? 'Non initialisé',
      previousResult: old?.result ?? 'Non initialisé',
      category: rules[rule][1],
      reason: current.rule
        ? current.reason
        : 'Fin de l’adaptation précédente. ' + current.reason,
    })
  }
  return events.sort((a, b) => rules[b.rule][2] - rules[a.rule][2])
}
export function isNotice(entry: EventEntry) {
  return (
    (entry.rule === 'R03' && entry.result === 'Mode dégradé') ||
    (entry.rule === 'R04' && entry.previousResult === 'Mode dégradé') ||
    (entry.rule === 'R05' &&
      entry.input === 'Fermé' &&
      entry.before !== 'Fermé') ||
    (entry.rule === 'R06' && entry.input === 'Indisponible') ||
    (entry.rule === 'R07' && entry.result.startsWith('Forte affluence'))
  )
}

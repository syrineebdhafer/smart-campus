import type { Mode } from '../types/campus'
import type { EventEntry } from './adaptationEngine'
import { campusGraph, vertexName } from '../data/campusGraph'
import { shortestRoute, type Route } from './navigationEngine'
export const navigationEvents = {
  'NAV-CALCUL': 'Itinéraire calculé',
  'NAV-DEPART': 'Départ modifié',
  'NAV-FERMETURE': 'Passage fermé évité',
  'NAV-ACCESSIBILITE': 'Escaliers évités',
  'NAV-IMPOSSIBLE': 'Aucun chemin autorisé',
  'NAV-RECALCUL': 'Itinéraire actualisé',
} as const
export type NavigationId = keyof typeof navigationEvents
export function routeLabel(r: Route | null) {
  if (!r) return 'Aucun itinéraire sélectionné'
  return r.path.length
    ? r.path.map(vertexName).join(' → ') + ' · ' + r.meters + ' m'
    : r.reason
}
export function comparisonReason(before: Route | null, after: Route) {
  if (!before) return 'Premier calcul pour la destination choisie.'
  const changes: string[] = []
  if (before.start !== after.start) changes.push('changement de départ')
  if (before.destination !== after.destination)
    changes.push('changement de destination')
  if (before.constraints.stepFree !== after.constraints.stepFree)
    changes.push('modification de la préférence sans marches')
  if (before.constraints.closed.join() !== after.constraints.closed.join())
    changes.push('modification des passages fermés')
  return changes.length
    ? 'Recalcul après ' + changes.join(' et ') + '.'
    : 'Le départ, la destination et les contraintes sont identiques.'
}
export function routeChanges(
  old: Route | null,
  next: Route | null,
  mode: Mode,
  timestamp: string,
  makeId: () => string,
) {
  const entries: (Omit<EventEntry, 'rule'> & { rule: NavigationId })[] = []
  if (!next || next.status === 'unknown' || old === next) return entries
  const changed =
    old?.start !== next.start ||
    old.destination !== next.destination ||
    old.status !== next.status ||
    old.edges.map((e) => e.id).join() !== next.edges.map((e) => e.id).join()
  if (!changed) return entries
  function add(rule: NavigationId, reason: string) {
    const before = routeLabel(old),
      result = routeLabel(next)
    entries.push({
      id: makeId(),
      rule,
      category: 'Navigation',
      attribute: navigationEvents[rule],
      before,
      input: result,
      previousResult: before,
      result,
      reason,
      mode,
      timestamp,
    })
  }
  if (next.status !== 'ok') {
    add('NAV-IMPOSSIBLE', next.reason)
    return entries
  }
  add(
    old?.status === 'ok' && old.destination === next.destination
      ? old.start !== next.start
        ? 'NAV-DEPART'
        : 'NAV-RECALCUL'
      : 'NAV-CALCUL',
    next.reason,
  )
  // Comparaison contrefactuelle : signaler uniquement les restrictions qui modifient ce chemin.
  if (next.constraints.closed.length) {
    const without = shortestRoute(campusGraph, next.start, next.destination, {
      ...next.constraints,
      closed: [],
    })
    const skipped = without.edges.filter((e) =>
      next.constraints.closed.includes(e.id),
    )
    if (skipped.length)
      add(
        'NAV-FERMETURE',
        'Contournement de ' +
          skipped
            .map((e) => vertexName(e.from) + ' – ' + vertexName(e.to))
            .join(', ') +
          '.',
      )
  }
  if (next.constraints.stepFree) {
    const without = shortestRoute(campusGraph, next.start, next.destination, {
      ...next.constraints,
      stepFree: false,
    })
    if (without.edges.some((e) => !e.stepFree))
      add(
        'NAV-ACCESSIBILITE',
        'Le trajet le plus court sans cette préférence emprunterait des escaliers.',
      )
  }
  return entries
}

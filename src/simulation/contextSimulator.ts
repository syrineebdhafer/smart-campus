import { campusGraph } from '../data/campusGraph'
import { percent } from '../data/adaptationConfig'
import { services } from '../data/campus'
import {
  activities,
  needs,
  devices,
  accessibilityOptions,
  crowds,
  lightLevels,
} from '../types/campus'
import type { Scenario, ServiceStatus } from '../types/campus'

function statuses(
  crowd: ServiceStatus['crowd'] = 'Faible',
  available = true,
): Scenario['services'] {
  return Object.fromEntries(services.map((s) => [s.id, { crowd, available }]))
}
export const initialScenario: Scenario = {
  source: 'simulation',
  date: '2026-11-30',
  time: '09:30',
  placeId: 'bibliotheque',
  activity: 'Études',
  need: 'Étudier',
  accessibility: 'Standard',
  light: 'Modérée',
  online: true,
  device: 'Ordinateur',
  services: statuses(),
}
const definitions: [string, Partial<Scenario>][] = [
  [
    'Étudiant arrivant le matin',
    {
      time: '08:00',
      activity: 'Déplacement',
      need: 'Trouver un bâtiment',
      device: 'Mobile',
    },
  ],
  [
    'Étudiant recherchant un service administratif',
    {
      placeId: 'scolarite',
      activity: 'Démarches administratives',
      need: 'Obtenir un document',
    },
  ],
  [
    'Service saturé',
    {
      placeId: 'restaurant',
      time: '12:30',
      activity: 'Pause',
      need: 'Se restaurer',
      services: {
        ...statuses(),
        restaurant: { crowd: 'Saturée', available: true },
      },
    },
  ],
  [
    'Campus fermé en soirée',
    { time: '21:00', light: 'Faible', services: statuses('Faible', false) },
  ],
  ['Connexion interrompue', { online: false, device: 'Mobile' }],
  ['Faible luminosité', { time: '07:00', light: 'Faible' }],
  [
    'Utilisateur ayant besoin d’une interface accessible',
    { accessibility: 'Contraste renforcé' },
  ],
]
definitions.push(
  [
    'Déplacement normal vers un service',
    { routeDestination: 'restaurant', time: '12:30' },
  ],
  [
    'Passage principal temporairement fermé',
    { routeDestination: 'restaurant', time: '12:30', closedPassages: ['ab'] },
  ],
  [
    'Étudiant nécessitant un itinéraire sans marches',
    { routeDestination: 'restaurant', time: '12:30', routeStepFree: true },
  ],
)
export const presets = definitions.map(([name, overrides]) => ({
  name,
  scenario: { ...initialScenario, ...overrides },
}))
export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value))
    return false
  const date = new Date(value + 'T12:00:00Z')
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  )
}
export function readScenario(raw: unknown): Scenario | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<Scenario>
  if (
    s.source !== 'simulation' ||
    !services.some((p) => p.id === s.placeId) ||
    !activities.includes(s.activity!) ||
    typeof s.time !== 'string' ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)
  )
    return null
  // Reprise des quatre champs persistés par la phase 1.
  if (
    Object.keys(s).every((k) =>
      ['source', 'placeId', 'activity', 'time'].includes(k),
    )
  )
    return {
      ...initialScenario,
      placeId: s.placeId!,
      activity: s.activity!,
      time: s.time,
    }
  if (
    (s.lightPercent !== undefined && !percent(s.lightPercent)) ||
    (s.closedPassages !== undefined &&
      (!Array.isArray(s.closedPassages) ||
        !s.closedPassages.every((id) =>
          campusGraph.edges.some((e) => e.id === id),
        ))) ||
    (s.routeStepFree !== undefined && typeof s.routeStepFree !== 'boolean') ||
    (s.routeDestination !== undefined &&
      !services.some((p) => p.id === s.routeDestination)) ||
    !isDate(s.date) ||
    !needs.includes(s.need!) ||
    !accessibilityOptions.includes(s.accessibility!) ||
    !devices.includes(s.device!) ||
    !lightLevels.includes(s.light!) ||
    typeof s.online !== 'boolean'
  )
    return null
  if (
    !services.every((p) => {
      const status = s.services?.[p.id]
      return (
        status &&
        (status.crowdPercent === undefined || percent(status.crowdPercent)) &&
        crowds.includes(status.crowd) &&
        typeof status.available === 'boolean'
      )
    })
  )
    return null
  return {
    source: 'simulation',
    closedPassages: [...new Set(s.closedPassages ?? [])].sort(),
    routeStepFree: s.routeStepFree === true,
    routeDestination: s.routeDestination,
    placeId: s.placeId!,
    activity: s.activity!,
    time: s.time,
    date: s.date,
    need: s.need!,
    accessibility: s.accessibility!,
    device: s.device!,
    light: s.light!,
    lightPercent: s.lightPercent,
    online: s.online,
    services: Object.fromEntries(
      services.map((p) => {
        const { crowd, available, crowdPercent } = s.services![p.id]
        return [p.id, { crowd, available, crowdPercent }]
      }),
    ),
  }
}

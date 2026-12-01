import {
  recommend,
  rankingChanges,
  type Ranking,
  type JournalEntry,
} from '../engines/recommendationEngine'
import {
  campusNetwork,
  type Network,
  type Route,
} from '../engines/navigationEngine'
import { routeChanges } from '../engines/navigationEvents'
import { campusGraph } from '../data/campusGraph'
import { interpretContext, type Facts } from '../engines/contextReasoning'
import {
  adapt,
  transitions,
  isNotice,
  type View,
  type EventEntry,
} from '../engines/adaptationEngine'
import {
  thresholds,
  simulatedLight,
  simulatedCrowd,
} from '../data/adaptationConfig'
import { create } from 'zustand'
import { services } from '../data/campus'
import { readLocal, saveLocal } from '../utils/storage'
import { readScenario } from '../simulation/contextSimulator'
import { activities, needs, accessibilityOptions } from '../types/campus'
import type {
  CampusContext,
  Datum,
  Position,
  Preferences,
  Scenario,
  Sensors,
  Theme,
  Source,
  Device,
} from '../types/campus'
import { sampleSensors, locate } from './acquisition'

function datum<T>(
  value: T | null | undefined,
  source: Exclude<Source, 'unavailable'>,
): Datum<T> {
  return value == null
    ? { source: 'unavailable', value: null }
    : { source, value }
}
interface Inputs {
  scenario: Scenario | null
  sensors: Sensors
  position: Position | null
  preferences: Preferences
  declaredTheme: Theme | null
}
function project(input: Inputs): CampusContext {
  const { scenario: s, sensors: b, preferences: p } = input
  const sensorSource = s ? 'simulated' : 'real'
  const personSource = s ? 'simulated' : 'declared'
  const date = s?.date ?? b.date
  const time = s?.time ?? b.time
  const hour = Number(time.slice(0, 2))
  const place = services.find((service) => service.id === s?.placeId)
  const device: Device | null =
    b.width === null
      ? null
      : b.width < 768
        ? 'Mobile'
        : b.width < 1024
          ? 'Tablette'
          : 'Ordinateur'
  return {
    mode: s ? 'simulation' : 'real',
    updatedAt: new Date().toISOString(),
    user: {
      profile: datum('Emma Ben Ali · Étudiante', 'simulated'),
      theme: datum(input.declaredTheme, 'declared'),
      activity: datum(s?.activity ?? p.activity, personSource),
      need: datum(s?.need ?? p.need, personSource),
      accessibility: datum(s?.accessibility ?? p.accessibility, personSource),
    },
    spatial: {
      position: datum(s ? null : input.position, 'real'),
      placeId: datum(place?.id, 'simulated'),
      building: datum(place?.building, 'simulated'),
      zone: datum(place?.zone, 'simulated'),
    },
    temporal: {
      date: datum(date, sensorSource),
      time: datum(time, sensorSource),
      weekday: datum(
        new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', {
          weekday: 'long',
        }),
        sensorSource,
      ),
      period: datum(
        hour < 6
          ? 'Nuit'
          : hour < 12
            ? 'Matin'
            : hour < 18
              ? 'Après-midi'
              : hour < 22
                ? 'Soirée'
                : 'Nuit',
        sensorSource,
      ),
    },
    environmental: {
      lightPercent: datum(
        s ? (s.lightPercent ?? simulatedLight[s.light]) : null,
        'simulated',
      ),
      light: datum(s?.light, 'simulated'),
      services: Object.fromEntries(
        services.map((service) => {
          const status = s?.services[service.id]
          return [
            service.id,
            {
              crowdPercent: datum(
                status
                  ? (status.crowdPercent ?? simulatedCrowd[status.crowd])
                  : null,
                'simulated',
              ),
              crowd: datum(status?.crowd, 'simulated'),
              available: datum(status?.available, 'simulated'),
            },
          ]
        }),
      ),
    },
    technical: {
      online: datum(s?.online ?? b.online, sensorSource),
      width: datum(b.width, 'real'),
      height: datum(b.height, 'real'),
      device: datum(s?.device ?? device, sensorSource),
      systemTheme: datum(b.systemTheme, 'real'),
    },
  }
}
function loadPreferences(): Preferences {
  const p = readLocal('sc-preferences') as Partial<Preferences> | null
  return {
    activity:
      p?.activity && activities.includes(p.activity) ? p.activity : null,
    favoriteId: services.some((s) => s.id === p?.favoriteId)
      ? p!.favoriteId
      : null,
    stepFreeRequired: p?.stepFreeRequired === true,
    need: p?.need && needs.includes(p.need) ? p.need : null,
    accessibility:
      p?.accessibility && accessibilityOptions.includes(p.accessibility)
        ? p.accessibility
        : null,
  }
}
function networkFor(input: Inputs, manual: string | null, prior?: Network) {
  return campusNetwork(
    manual ?? input.scenario?.placeId ?? null,
    {
      stepFree: !!(
        input.preferences.stepFreeRequired || input.scenario?.routeStepFree
      ),
      closed: input.scenario?.closedPassages ?? [],
    },
    prior,
  )
}
interface State extends Inputs {
  network: Network
  manualOrigin: string | null
  destination: string | null
  route: Route | null
  routeComparison: { before: Route | null; after: Route | null } | null
  setOrigin: (id: string | null) => void
  setDestination: (id: string | null) => void

  facts: Facts
  view: View
  ranking: Ranking
  rankingComparison: { before: Ranking; after: Ranking } | null
  journal: JournalEntry[]
  notices: JournalEntry[]
  comparison: EventEntry[] | null
  clearJournal: () => void
  visit: string | null
  selectVisit: (id: string) => void

  context: CampusContext
  theme: Theme
  read: string[]
  storageError: boolean
  geoStatus: string
  locating: boolean
  refresh: () => void
  setContext: (s: Scenario) => void
  returnReal: () => void
  resetContext: () => void
  setPreferences: (p: Preferences) => void
  setTheme: (t: Theme | null) => void
  markRead: (ids: string[]) => void
  requestPosition: () => Promise<void>
}
export function createCampusStore() {
  let request = 0
  let sequence = 0
  const makeId = () => 'event-' + ++sequence
  const theme = readLocal('sc-theme')
  const read = readLocal('sc-read')
  const inputs: Inputs = {
    scenario: readScenario(readLocal('sc-context')),
    sensors: sampleSensors(),
    position: null,
    preferences: loadPreferences(),
    declaredTheme: theme === 'dark' || theme === 'light' ? theme : null,
  }
  return create<State>((set, get) => {
    const context = project(inputs)
    const facts = interpretContext(context)
    const view = adapt(facts)
    const network = networkFor(inputs, null)
    const destination = inputs.scenario?.routeDestination ?? null
    const route = destination ? network.routes[destination] : null
    const ranking = recommend(facts, inputs.preferences, network)
    const initial = transitions(
      undefined,
      view,
      context.mode,
      context.updatedAt,
      makeId,
    )
    function update(patch: Partial<State>) {
      const state = get()
      const context = project({ ...state, ...patch })
      const facts = interpretContext(context)
      const view = adapt(facts, state.view)
      const events = transitions(
        state.view,
        view,
        context.mode,
        context.updatedAt,
        makeId,
      )
      const input = { ...state, ...patch }
      const network = networkFor(input, input.manualOrigin, state.network)
      const route = input.destination ? network.routes[input.destination] : null
      const navEvents = routeChanges(
        state.route,
        route,
        context.mode,
        context.updatedAt,
        makeId,
      )
      const ranking = recommend(facts, input.preferences, network)
      const changes = rankingChanges(
        state.ranking,
        ranking,
        context.mode,
        context.updatedAt,
        makeId,
      )
      const journalBatch = [...events, ...changes, ...navEvents]
      const notices = [
        ...events.filter(isNotice),
        ...changes.filter(
          (e) =>
            e.rule === 'REC-CHOIX' ||
            (e.rule === 'REC-ALTERNATIVES' &&
              !changes.some((c) => c.rule === 'REC-CHOIX')),
        ),
      ]
      set({
        ...patch,
        network,
        route,
        routeComparison:
          'scenario' in patch
            ? patch.scenario
              ? { before: state.route, after: route }
              : null
            : state.routeComparison,
        context,
        facts,
        view,
        ranking,
        rankingComparison:
          'scenario' in patch
            ? patch.scenario
              ? { before: state.ranking, after: ranking }
              : null
            : state.rankingComparison,
        theme: view.theme,
        visit:
          state.visit &&
          view.services[state.visit]?.visitAllowed &&
          network.routes[state.visit]?.status !== 'unreachable'
            ? state.visit
            : null,
        comparison:
          'scenario' in patch
            ? patch.scenario
              ? events
              : null
            : state.comparison,
        journal: journalBatch.length
          ? [...journalBatch, ...state.journal].slice(0, thresholds.logLimit)
          : state.journal,
        notices: notices.length
          ? [...notices, ...state.notices].slice(0, thresholds.logLimit)
          : state.notices,
      })
    }
    function changeMode(scenario: Scenario | null) {
      request++
      update({
        scenario,
        manualOrigin: null,
        destination: get().destination ?? scenario?.routeDestination ?? null,
        sensors: sampleSensors(),
        position: null,
        locating: false,
        geoStatus: '',
        storageError: !saveLocal('sc-context', scenario),
      })
    }
    return {
      ...inputs,
      network,
      destination,
      route,
      manualOrigin: null,
      routeComparison: null,
      setOrigin: (id) => {
        if (
          id !== get().manualOrigin &&
          (id === null || campusGraph.vertices.some((v) => v.id === id))
        )
          update({ manualOrigin: id })
      },
      setDestination: (id) => {
        if (
          id !== get().destination &&
          (id === null || services.some((s) => s.id === id))
        )
          update({ destination: id })
      },
      context,
      facts,
      view,
      theme: view.theme,
      ranking,
      rankingComparison: null,
      journal: [
        ...initial,
        ...routeChanges(null, route, context.mode, context.updatedAt, makeId),
      ],
      notices: initial.filter(isNotice),
      comparison: null,
      visit: null,
      clearJournal: () => set({ journal: [] }),
      selectVisit: (id) => {
        if (
          get().view.services[id]?.visitAllowed &&
          get().network.routes[id]?.status !== 'unreachable'
        )
          set({ visit: id })
      },
      read: Array.isArray(read)
        ? read.filter((id): id is string => typeof id === 'string')
        : [],
      storageError: false,
      geoStatus: '',
      locating: false,
      refresh: () => {
        const { sensors: old, scenario } = get()
        const next = sampleSensors()
        // Seules les dimensions et la préférence système restent observées en simulation.
        if (scenario) {
          next.date = old.date
          next.time = old.time
          if(next.online!==old.online&&next.width===old.width&&next.height===old.height&&next.systemTheme===old.systemTheme){
            set({sensors:next});return
          }
        }
        if (
          (Object.keys(next) as (keyof Sensors)[]).some(
            (key) => old[key] !== next[key],
          )
        )
          update({ sensors: next })
      },
      setContext: (s) => {
        const scenario = readScenario(s)
        if (scenario) changeMode(scenario)
      },
      returnReal: () => {
        if (get().scenario) changeMode(null)
      },
      resetContext: () => changeMode(null),
      setTheme: (theme) =>
        update({
          declaredTheme: theme,
          storageError: !saveLocal('sc-theme', theme),
        }),
      setPreferences: (preferences) =>
        update({
          preferences,
          storageError: !saveLocal('sc-preferences', preferences),
        }),
      markRead: (ids) => {
        const read = [...new Set([...get().read, ...ids])]
        set({
          read,
          storageError: !saveLocal(
            'sc-read',
            read.filter((id) => !id.startsWith('event-')),
          ),
        })
      },
      requestPosition: async () => {
        if (get().scenario || get().locating) return
        const current = ++request
        set({ locating: true, geoStatus: 'Recherche de la position…' })
        try {
          const position = await locate()
          if (current === request)
            update({
              position,
              locating: false,
              geoStatus: 'Position reçue pour cette session.',
            })
        } catch (error) {
          if (current === request)
            update({
              position: null,
              locating: false,
              geoStatus:
                error instanceof Error
                  ? error.message
                  : 'Position indisponible.',
            })
        }
      },
    }
  })
}
export const useCampus = createCampusStore()

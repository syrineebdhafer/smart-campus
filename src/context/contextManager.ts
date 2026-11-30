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
      light: datum(s?.light, 'simulated'),
      services: Object.fromEntries(
        services.map((service) => {
          const status = s?.services[service.id]
          return [
            service.id,
            {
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
    need: p?.need && needs.includes(p.need) ? p.need : null,
    accessibility:
      p?.accessibility && accessibilityOptions.includes(p.accessibility)
        ? p.accessibility
        : null,
  }
}
interface State extends Inputs {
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
  setTheme: (t: Theme) => void
  markRead: (ids: string[]) => void
  requestPosition: () => Promise<void>
}
export function createCampusStore() {
  let request = 0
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
    function update(patch: Partial<State>) {
      const state = get()
      set({ ...patch, context: project({ ...state, ...patch }) })
    }
    function changeMode(scenario: Scenario | null) {
      request++
      update({
        scenario,
        sensors: sampleSensors(),
        position: null,
        locating: false,
        geoStatus: '',
        storageError: !saveLocal('sc-context', scenario),
      })
    }
    return {
      ...inputs,
      context: project(inputs),
      theme: inputs.declaredTheme ?? 'light',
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
          next.online = old.online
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
          theme,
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
        set({ read, storageError: !saveLocal('sc-read', read) })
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

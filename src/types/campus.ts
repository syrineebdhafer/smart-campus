export type Theme = 'light' | 'dark'
export const activities = [
  'Études',
  'Pause',
  'Déplacement',
  'Démarches administratives',
] as const
export const needs = [
  'Étudier',
  'Se restaurer',
  'Trouver un bâtiment',
  'Obtenir un document',
  'Se reposer',
] as const
export const accessibilityOptions = [
  'Standard',
  'Texte agrandi',
  'Contraste renforcé',
  'Mouvements réduits',
] as const
export const devices = ['Mobile', 'Tablette', 'Ordinateur'] as const
export const lightLevels = ['Faible', 'Modérée', 'Forte'] as const
export const crowds = ['Faible', 'Modérée', 'Saturée'] as const
export type Activity = (typeof activities)[number]
export type Device = (typeof devices)[number]
export type Mode = 'real' | 'simulation'
export type Source = 'real' | 'simulated' | 'declared' | 'unavailable'
export type Datum<T> =
  | { source: Exclude<Source, 'unavailable'>; value: T }
  | { source: 'unavailable'; value: null }
export interface Preferences {
  favoriteId?: string | null
  stepFreeRequired?: boolean
  activity: Activity | null
  need: (typeof needs)[number] | null
  accessibility: (typeof accessibilityOptions)[number] | null
}
export interface ServiceStatus {
  crowdPercent?: number
  crowd: (typeof crowds)[number]
  available: boolean
}
export interface Scenario {
  closedPassages?: string[]
  routeStepFree?: boolean
  routeDestination?: string
  source: 'simulation'
  date: string
  time: string
  placeId: string
  activity: Activity
  need: NonNullable<Preferences['need']>
  accessibility: NonNullable<Preferences['accessibility']>
  lightPercent?: number
  light: (typeof lightLevels)[number]
  services: Record<string, ServiceStatus>
  online: boolean
  device: Device
}
export interface Sensors {
  date: string
  time: string
  online: boolean | null
  width: number | null
  height: number | null
  systemTheme: Theme | null
}
export interface Position {
  latitude: number
  longitude: number
  accuracy: number
}
export interface CampusContext {
  mode: Mode
  updatedAt: string
  user: {
    profile: Datum<string>
    theme: Datum<Theme>
    activity: Datum<Activity>
    need: Datum<NonNullable<Preferences['need']>>
    accessibility: Datum<NonNullable<Preferences['accessibility']>>
  }
  spatial: {
    position: Datum<Position>
    placeId: Datum<string>
    building: Datum<string>
    zone: Datum<string>
  }
  temporal: {
    date: Datum<string>
    time: Datum<string>
    weekday: Datum<string>
    period: Datum<string>
  }
  environmental: {
    lightPercent: Datum<number>
    light: Datum<Scenario['light']>
    services: Record<
      string,
      {
        crowdPercent: Datum<number>
        crowd: Datum<ServiceStatus['crowd']>
        available: Datum<boolean>
      }
    >
  }
  technical: {
    online: Datum<boolean>
    width: Datum<number>
    height: Datum<number>
    device: Datum<Device>
    systemTheme: Datum<Theme>
  }
}
export interface CampusService {
  stepFree: boolean | null
  id: string
  name: string
  category: string
  building: string
  zone: string
  hours: string
  description: string
  x: number
  y: number
}
export interface Adaptation {
  id: string
  reason: string
  timestamp: string
}

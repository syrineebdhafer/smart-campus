export type Theme = 'light' | 'dark'
export type Activity = 'Études' | 'Pause' | 'Déplacement'
export interface CampusContext {
  source: 'simulation'
  placeId: string
  activity: Activity
  time: string
}
export interface CampusService {
  id: string
  name: string
  category: string
  building: string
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

import type { Activity, Preferences } from '../types/campus'
export const weights = {
  relevance: 35,
  proximity: 25,
  hours: 20,
  crowd: 15,
  preference: 5,
} as const
export const needShare = 0.8
export const needCategory: Record<
  NonNullable<Preferences['need']>,
  string | null
> = {
  Étudier: 'Études',
  'Obtenir un document': 'Administration',
  'Se restaurer': 'Restauration',
  'Se reposer': null,
  'Trouver un bâtiment': null,
}
export const activityCategory: Record<Activity, string | null> = {
  Études: 'Études',
  'Démarches administratives': 'Administration',
  Pause: null,
  Déplacement: null,
}

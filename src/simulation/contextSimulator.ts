import type { CampusContext } from '../types/campus'
import { services } from '../data/campus'
export const initialContext: CampusContext = {
  source: 'simulation',
  placeId: 'bibliotheque',
  activity: 'Études',
  time: '09:30',
}
export function isContext(value: unknown): value is CampusContext {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<CampusContext>
  return (
    item.source === 'simulation' &&
    services.some((s) => s.id === item.placeId) &&
    ['Études', 'Pause', 'Déplacement'].includes(item.activity ?? '') &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(item.time ?? '')
  )
}

export const thresholds = {
  darkBelow: 30,
  lightAbove: 40,
  crowdAbove: 75,
  mediumCrowd: 40,
  smallWidth: 768,
  logLimit: 150,
}
export const simulatedLight = { Faible: 20, Modérée: 50, Forte: 80 }
export const simulatedCrowd = { Faible: 20, Modérée: 50, Saturée: 90 }
export const campusHours = {
  start: '07:00',
  end: '20:00',
  days: [1, 2, 3, 4, 5, 6],
}
export const serviceHours: Record<
  string,
  { start: string; end: string; days: number[] }
> = {
  bibliotheque: { start: '08:00', end: '19:00', days: [1, 2, 3, 4, 5, 6] },
  restaurant: { start: '11:30', end: '14:30', days: [1, 2, 3, 4, 5] },
  informatique: { start: '08:00', end: '18:00', days: [1, 2, 3, 4, 5] },
  scolarite: { start: '09:00', end: '16:00', days: [1, 2, 3, 4, 5] },
}
export function displayHours(hours: typeof campusHours) {
  const weekdays = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
  return (
    hours.days.map((day) => weekdays[day]).join(', ') +
    ' · ' +
    hours.start +
    ' – ' +
    hours.end
  )
}
export const campusHoursLabel =
  'Du lundi au samedi, de ' + campusHours.start + ' à ' + campusHours.end
export function percent(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  )
}

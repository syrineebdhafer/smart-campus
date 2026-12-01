import { services } from '../data/campus'
import { campusHours, serviceHours, thresholds } from '../data/adaptationConfig'
import type { CampusContext } from '../types/campus'

type Hours = typeof campusHours
function within(hours: Hours, day: number, time: string) {
  return hours.days.includes(day) && time >= hours.start && time < hours.end
}
function nextOpening(date: string, time: string, hours: Hours) {
  const day = new Date(date + 'T12:00:00Z')
  const start =
    hours.start > campusHours.start ? hours.start : campusHours.start
  for (let offset = 0; offset <= 7; offset++) {
    const number = day.getUTCDay()
    if (
      (offset > 0 || time < start) &&
      within(campusHours, number, start) &&
      within(hours, number, start)
    )
      return (
        day.toLocaleDateString('fr-FR', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          timeZone: 'UTC',
        }) +
        ' à ' +
        start
      )
    day.setUTCDate(day.getUTCDate() + 1)
  }
  return null
}
export function interpretContext(c: CampusContext) {
  const date = c.temporal.date.value,
    time = c.temporal.time.value
  const day = date ? new Date(date + 'T12:00:00Z').getUTCDay() : null
  const campusOpen =
    day !== null && time !== null ? within(campusHours, day, time) : null
  const place = services.find((s) => s.id === c.spatial.placeId.value)
  const serviceFacts = services.map((s) => {
    const hours = serviceHours[s.id],
      env = c.environmental.services[s.id]
    const scheduled =
      day !== null && time !== null
        ? within(hours, day, time) && campusOpen
        : null
    const state =
      scheduled === false
        ? 'Fermé'
        : env.available.value === false
          ? 'Indisponible'
          : scheduled === true && env.available.value === true
            ? 'Ouvert'
            : 'Inconnu'
    const crowd = env.crowdPercent.value
    const level =
      crowd === null
        ? null
        : crowd > thresholds.crowdAbove
          ? 'Élevée'
          : crowd >= thresholds.mediumCrowd
            ? 'Moyenne'
            : 'Faible'
    const proximity = !place
      ? null
      : place.id === s.id
        ? 'Sur place'
        : place.zone === s.zone
          ? 'Même zone'
          : 'Autre zone'
    return {
      id: s.id,
      name: s.name,
      category: s.category,
      state,
      scheduled,
      stepFree: s.stepFree,
      hours: s.hours,
      crowd,
      level,
      proximity,
      next:
        state === 'Fermé' && date && time
          ? nextOpening(date, time, hours)
          : null,
    }
  })
  const light = c.environmental.lightPercent.value
  return {
    period: c.temporal.period.value,
    campusOpen,
    services: serviceFacts,
    origin: place?.id ?? null,
    place: place?.name ?? null,
    light,
    lighting:
      light === null
        ? null
        : light < thresholds.darkBelow
          ? 'Sombre'
          : light > thresholds.lightAbove
            ? 'Lumineux'
            : 'Intermédiaire',
    online: c.technical.online.value,
    need: c.user.need.value,
    activity: c.user.activity.value,
    accessibility: c.user.accessibility.value,
    device: c.technical.device.value,
    manualTheme: c.user.theme.value,
    systemTheme: c.technical.systemTheme.value,
    width: c.technical.width.value,
    mode: c.mode,
  }
}
export type Facts = ReturnType<typeof interpretContext>

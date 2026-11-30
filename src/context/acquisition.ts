import type { Position, Sensors } from '../types/campus'
export function sampleSensors(): Sensors {
  const now = new Date()
  const two = (n: number) => String(n).padStart(2, '0')
  const media =
    typeof window !== 'undefined'
      ? window.matchMedia?.('(prefers-color-scheme: dark)')
      : undefined
  return {
    date: [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join(
      '-',
    ),
    time: two(now.getHours()) + ':' + two(now.getMinutes()),
    online: typeof navigator?.onLine === 'boolean' ? navigator.onLine : null,
    width: typeof window !== 'undefined' ? window.innerWidth : null,
    height: typeof window !== 'undefined' ? window.innerHeight : null,
    systemTheme: media ? (media.matches ? 'dark' : 'light') : null,
  }
}
export function observeBrowser(update: () => void) {
  const events = ['online', 'offline', 'resize', 'pageshow'] as const
  const media = window.matchMedia?.('(prefers-color-scheme: dark)')
  events.forEach((event) => window.addEventListener(event, update))
  media?.addEventListener('change', update)
  document.addEventListener('visibilitychange', update)
  const interval = window.setInterval(update, 10000)
  update()
  return () => {
    events.forEach((event) => window.removeEventListener(event, update))
    media?.removeEventListener('change', update)
    document.removeEventListener('visibilitychange', update)
    window.clearInterval(interval)
  }
}
export function locate(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(
        new Error('La géolocalisation est indisponible dans ce navigateur.'),
      )
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: coords.accuracy,
        }),
      (error) => {
        const messages = [
          'Position indisponible.',
          'Autorisation de localisation refusée.',
          'La position ne peut pas être déterminée.',
          'Le délai de localisation est dépassé.',
        ]
        reject(new Error(messages[error.code] ?? messages[0]))
      },
      { timeout: 10000, maximumAge: 0 },
    )
  })
}

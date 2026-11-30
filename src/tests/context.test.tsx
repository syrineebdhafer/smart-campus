// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCampusStore } from '../context/contextManager'
import { observeBrowser } from '../context/acquisition'
import { initialScenario, presets } from '../simulation/contextSimulator'

const locationMock = { latitude: 36.81, longitude: 10.18, accuracy: 12 }
function mockLocation(getCurrentPosition: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('navigator', {
    onLine: true,
    geolocation: { getCurrentPosition },
  })
}
beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Contexte effectif', () => {
  it('démarre en mode réel avec une provenance explicite', () => {
    const c = createCampusStore().getState().context
    expect(c.mode).toBe('real')
    expect(c.temporal.time.source).toBe('real')
    expect(c.user.profile.source).toBe('simulated')
    expect(c.spatial.position).toEqual({ value: null, source: 'unavailable' })
    expect(c.environmental.services.restaurant.crowd.source).toBe('unavailable')
  })
  it('restaure un ancien scénario et ignore une date impossible', () => {
    localStorage.setItem(
      'sc-context',
      JSON.stringify({
        source: 'simulation',
        activity: 'Pause',
        placeId: 'restaurant',
        time: '12:15',
      }),
    )
    expect(createCampusStore().getState().context.user.activity.value).toBe(
      'Pause',
    )
    localStorage.setItem(
      'sc-context',
      JSON.stringify({ ...initialScenario, date: '2026-02-30' }),
    )
    expect(createCampusStore().getState().context.mode).toBe('real')
  })
  it.each(presets)('applique le scénario $name', ({ scenario }) => {
    const store = createCampusStore()
    store.getState().setContext(scenario)
    const c = store.getState().context
    expect(c.mode).toBe('simulation')
    expect(c.temporal.time.value).toBe(scenario.time)
    expect(c.spatial.placeId.value).toBe(scenario.placeId)
    expect(c.user.accessibility.value).toBe(scenario.accessibility)
    expect(c.technical.online).toEqual({
      source: 'simulated',
      value: scenario.online,
    })
    expect(c.environmental.light.value).toBe(scenario.light)
    for (const [id, status] of Object.entries(scenario.services)) {
      expect(c.environmental.services[id].crowd.value).toBe(status.crowd)
      expect(c.environmental.services[id].available.value).toBe(
        status.available,
      )
    }
  })
  it('restaure les préférences et les retrouve après réinitialisation', () => {
    const store = createCampusStore()
    const prefs = {
      need: 'Obtenir un document',
      activity: 'Pause',
      accessibility: 'Texte agrandi',
    } as const
    store.getState().setPreferences(prefs)
    store.getState().setTheme('dark')
    store.getState().setContext(initialScenario)
    const restored = createCampusStore()
    expect(restored.getState().context.mode).toBe('simulation')
    restored.getState().resetContext()
    const c = restored.getState().context
    expect(c.user.accessibility).toEqual({
      source: 'declared',
      value: 'Texte agrandi',
    })
    expect(c.user.theme.value).toBe('dark')
    expect(c.user.need.value).toBe(prefs.need)
    expect(c.spatial.placeId.value).toBeNull()
    expect(createCampusStore().getState().context.mode).toBe('real')
  })
})

describe('Acquisition et cycle de vie', () => {
  it('actualise la connexion sur événement et débranche les écouteurs', () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
    const store = createCampusStore()
    const stop = observeBrowser(store.getState().refresh)
    online.mockReturnValue(false)
    window.dispatchEvent(new Event('offline'))
    expect(store.getState().context.technical.online).toEqual({
      source: 'real',
      value: false,
    })
    online.mockReturnValue(true)
    window.dispatchEvent(new Event('online'))
    expect(store.getState().context.technical.online.value).toBe(true)
    stop()
    online.mockReturnValue(false)
    window.dispatchEvent(new Event('offline'))
    expect(store.getState().context.technical.online.value).toBe(true)
  })
  it('actualise la date à minuit et ignore les échantillons identiques', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 30, 23, 59, 55))
    const store = createCampusStore()
    const first = store.getState().context
    const stop = observeBrowser(store.getState().refresh)
    expect(store.getState().context).toBe(first)
    vi.advanceTimersByTime(10000)
    expect(store.getState().context.temporal.date.value).toBe('2026-12-01')
    expect(store.getState().context.updatedAt).not.toBe(first.updatedAt)
    stop()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('protège les valeurs simulées puis rééchantillonne le navigateur', () => {
    vi.useFakeTimers()
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
    const store = createCampusStore()
    store
      .getState()
      .setContext({
        ...initialScenario,
        time: '02:00',
        device: 'Mobile',
        online: true,
      })
    const stop = observeBrowser(store.getState().refresh)
    const original = store.getState().context
    online.mockReturnValue(false)
    window.dispatchEvent(new Event('offline'))
    vi.advanceTimersByTime(60000)
    expect(store.getState().context).toBe(original)
    vi.stubGlobal('innerWidth', 1400)
    window.dispatchEvent(new Event('resize'))
    expect(store.getState().context.technical.width.value).toBe(1400)
    expect(store.getState().context.technical.device.value).toBe('Mobile')
    expect(store.getState().context.temporal.time.value).toBe('02:00')
    store.getState().returnReal()
    expect(store.getState().context.technical.device.value).toBe('Ordinateur')
    expect(store.getState().context.technical.online.value).toBe(false)
    stop()
  })
  it('écoute la préférence système et détache son observateur', () => {
    const media = Object.assign(new EventTarget(), { matches: false })
    vi.stubGlobal('matchMedia', () => media)
    const store = createCampusStore()
    const stop = observeBrowser(store.getState().refresh)
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(store.getState().context.technical.systemTheme.value).toBe('dark')
    stop()
    media.matches = false
    media.dispatchEvent(new Event('change'))
    expect(store.getState().context.technical.systemTheme.value).toBe('dark')
  })
  it('traite le refus de localisation après la demande explicite', async () => {
    const gps = vi.fn((_ok, fail) => fail({ code: 1 }))
    mockLocation(gps)
    const store = createCampusStore()
    expect(gps).not.toHaveBeenCalled()
    await store.getState().requestPosition()
    expect(store.getState().geoStatus).toMatch(/refusée/)
    expect(store.getState().context.spatial.position.source).toBe('unavailable')
  })
  it('conserve les coordonnées en mémoire sans attribuer un bâtiment', async () => {
    mockLocation(vi.fn((ok) => ok({ coords: locationMock })))
    const store = createCampusStore()
    await store.getState().requestPosition()
    const c = store.getState().context
    expect(c.spatial.position.value).toEqual(locationMock)
    expect(c.spatial.building.value).toBeNull()
    expect(localStorage.length).toBe(0)
    store.getState().resetContext()
    expect(store.getState().context.spatial.position.value).toBeNull()
  })
  it('ignore une réponse GPS tardive après le changement de mode', async () => {
    let success!: (position: unknown) => void
    mockLocation(
      vi.fn((ok) => {
        success = ok
      }),
    )
    const store = createCampusStore()
    const pending = store.getState().requestPosition()
    store.getState().setContext(initialScenario)
    success({ coords: locationMock })
    await pending
    store.getState().returnReal()
    expect(store.getState().context.spatial.position.value).toBeNull()
  })
})

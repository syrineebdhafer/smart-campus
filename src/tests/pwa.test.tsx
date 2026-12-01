// @vitest-environment jsdom
import { afterEach, it, expect, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { startPwa, usePwa } from '../pwa/lifecycle'
import {
  NetworkStatus,
  PwaActions,
  OfflineReadiness,
} from '../components/PwaStatus'
import { ContextBanner } from '../components/AdaptiveCampus'
import { useCampus } from '../context/contextManager'
import { initialScenario } from '../simulation/contextSimulator'
let stop: (() => void) | undefined
afterEach(() => {
  cleanup()
  stop?.()
  stop = undefined
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  usePwa.setState(usePwa.getInitialState(), true)
  useCampus.setState(useCampus.getInitialState(), true)
  localStorage.clear()
})
function offer() {
  const event = Object.assign(
    new Event('beforeinstallprompt', { cancelable: true }),
    {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    },
  )
  act(() => window.dispatchEvent(event))
  return event
}
it('montre le bouton uniquement pendant une proposition native utilisable', () => {
  stop = startPwa()
  render(<PwaActions />)
  expect(screen.queryByText('Installer Smart Campus')).toBeNull()
  const proposal = offer()
  fireEvent.click(
    screen.getByRole('button', { name: 'Installer Smart Campus' }),
  )
  expect(proposal.prompt).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Installer Smart Campus')).toBeNull()
  offer()
  act(() => window.dispatchEvent(new Event('appinstalled')))
  expect(screen.queryByText('Installer Smart Campus')).toBeNull()
})
it('masque l’installation en mode standalone', () => {
  vi.stubGlobal('matchMedia', () =>
    Object.assign(new EventTarget(), { matches: true }),
  )
  stop = startPwa()
  offer()
  expect(usePwa.getState().standalone).toBe(true)
  expect(usePwa.getState().install).toBeNull()
})
it('sépare le réseau réel et le scénario et conserve le calcul local', () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
  useCampus
    .getState()
    .setContext({
      ...initialScenario,
      online: false,
      routeDestination: 'restaurant',
    })
  render(
    <>
      <NetworkStatus />
      <ContextBanner />
      <OfflineReadiness />
    </>,
  )
  expect(screen.getByText('Réseau réel · en ligne')).toBeTruthy()
  expect(screen.getByText(/interrompue dans le scénario/)).toBeTruthy()
  const prior = useCampus.getState()
  online.mockReturnValue(false)
  act(() => useCampus.getState().refresh())
  expect(screen.getByText('Réseau réel · hors ligne')).toBeTruthy()
  expect(screen.getByText(/utilise ses ressources locales/)).toBeTruthy()
  expect(useCampus.getState().route?.meters).toBe(105)
  expect(useCampus.getState().journal).toBe(prior.journal)
  online.mockReturnValue(true)
  act(() => useCampus.getState().refresh())
  expect(useCampus.getState().context.technical.online.value).toBe(false)
  expect(screen.getByText('Réseau réel · en ligne')).toBeTruthy()
  expect(usePwa.getState().cache).toBe('inactive')
})
it('attend une action avant activation et ne recharge qu’une fois', async () => {
  const scriptURL = new URL('/sw.js', window.location.href).href
  const worker = { state: 'installed', postMessage: vi.fn() }
  const registration = Object.assign(new EventTarget(), {
    waiting: worker,
    installing: null,
  })
  const container = Object.assign(new EventTarget(), {
    controller: { scriptURL },
    register: vi.fn().mockResolvedValue(registration),
  })
  vi.stubGlobal('navigator', { serviceWorker: container })
  const reload = vi.fn()
  stop = startPwa(reload)
  await Promise.resolve()
  render(<PwaActions />)
  expect(screen.getByText('Nouvelle version disponible')).toBeTruthy()
  expect(worker.postMessage).not.toHaveBeenCalled()
  act(() => container.dispatchEvent(new Event('controllerchange')))
  expect(reload).not.toHaveBeenCalled()
  fireEvent.click(
    screen.getByRole('button', { name: 'Mettre à jour maintenant' }),
  )
  expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
  act(() => {
    container.dispatchEvent(new Event('controllerchange'))
    container.dispatchEvent(new Event('controllerchange'))
  })
  expect(reload).toHaveBeenCalledTimes(1)
})
it('ne confirme pas le cache lors d’un échec de première installation', async () => {
  const container = Object.assign(new EventTarget(), {
    controller: null,
    register: vi.fn().mockRejectedValue(new Error('indisponible')),
  })
  vi.stubGlobal('navigator', { serviceWorker: container })
  stop = startPwa()
  await vi.waitFor(() => expect(usePwa.getState().cache).toBe('failed'))
})

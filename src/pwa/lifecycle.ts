import { create } from 'zustand'
interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
interface PwaState {
  install: (() => Promise<void>) | null
  standalone: boolean
  cache: 'inactive' | 'preparing' | 'ready' | 'failed'
  update: (() => void) | null
}
export const usePwa = create<PwaState>(() => ({
  install: null,
  standalone: false,
  cache: 'inactive',
  update: null,
}))

// Une instance par document, indépendante des montages React et du simulateur.
export function startPwa(reload = () => window.location.reload()) {
  const media = window.matchMedia?.('(display-mode: standalone)')
  const standalone = () =>
    Boolean(
      media?.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone,
    )
  const display = () =>
    usePwa.setState({
      standalone: standalone(),
      ...(standalone() ? { install: null } : {}),
    })
  function onPrompt(raw: Event) {
    const event = raw as InstallPrompt
    if (standalone() || typeof event.prompt !== 'function') return
    event.preventDefault()
    usePwa.setState({
      install: async () => {
        usePwa.setState({ install: null })
        try {
          await event.prompt()
          await event.userChoice
        } catch {
          /* Le navigateur peut retirer sa proposition. */
        }
      },
    })
  }
  const installed = () => usePwa.setState({ install: null })
  display()
  window.addEventListener('beforeinstallprompt', onPrompt)
  window.addEventListener('appinstalled', installed)
  media?.addEventListener('change', display)
  const container = navigator.serviceWorker
  let disposed = false,
    requested = false,
    registration: ServiceWorkerRegistration | undefined
  let installing: ServiceWorker | null = null
  const base = new URL(import.meta.env.BASE_URL, window.location.origin)
  const script = new URL('sw.js', base).href
  function controlled() {
    return container?.controller?.scriptURL === script
  }
  function inspect() {
    if (disposed || !registration) return
    const waiting = registration.waiting
    usePwa.setState({
      cache: controlled() ? 'ready' : 'preparing',
      update:
        waiting && controlled()
          ? () => {
              if (requested || waiting.state === 'redundant') return
              requested = true
              usePwa.setState({ update: null })
              waiting.postMessage({ type: 'SKIP_WAITING' })
            }
          : null,
    })
  }
  function stateChanged() {
    inspect()
    if (installing?.state === 'redundant' && !controlled())
      usePwa.setState({ cache: 'failed' })
  }
  function observeInstall() {
    installing?.removeEventListener('statechange', stateChanged)
    installing = registration?.installing ?? null
    installing?.addEventListener('statechange', stateChanged)
    inspect()
  }
  function controllerChanged() {
    if (disposed || !controlled()) return
    inspect()
    if (requested) {
      requested = false
      reload()
    }
  }
  let lastCheck = Date.now()
  function checkUpdate() {
    if (
      document.visibilityState === 'visible' &&
      navigator.onLine &&
      Date.now() - lastCheck >= 3600000
    ) {
      lastCheck = Date.now()
      registration?.update().catch(() => {})
    }
  }
  if (container) {
    usePwa.setState({ cache: controlled() ? 'ready' : 'preparing' })
    container.addEventListener('controllerchange', controllerChanged)
    container
      .register(script, { scope: base.pathname, updateViaCache: 'none' })
      .then((reg) => {
        if (disposed) return
        registration = reg
        registration.addEventListener('updatefound', observeInstall)
        observeInstall()
      })
      .catch(() => {
        if (!disposed)
          usePwa.setState({ cache: controlled() ? 'ready' : 'failed' })
      })
    document.addEventListener('visibilitychange', checkUpdate)
  }
  return () => {
    disposed = true
    window.removeEventListener('beforeinstallprompt', onPrompt)
    window.removeEventListener('appinstalled', installed)
    media?.removeEventListener('change', display)
    container?.removeEventListener('controllerchange', controllerChanged)
    registration?.removeEventListener('updatefound', observeInstall)
    installing?.removeEventListener('statechange', stateChanged)
    document.removeEventListener('visibilitychange', checkUpdate)
  }
}

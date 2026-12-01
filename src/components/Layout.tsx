import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { observeBrowser } from '../context/acquisition'
import { useEffect, useRef, useState } from 'react'
import {
  Layers3,
  Bell,
  Menu,
  X,
  ChevronRight,
  PanelLeft,
  FlaskConical,
} from 'lucide-react'
import { NetworkStatus, PwaActions } from './PwaStatus'
import { ContextBanner } from './AdaptiveCampus'
import { groups } from './navigation'
import { useCampus } from '../context/contextManager'
import { useTheme } from '../hooks/useTheme'
import { notifications } from '../data/campus'
export function Layout() {
  useTheme()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef<'menu' | 'content' | null>(null)
  function closeMenu(target: 'menu' | 'content') {
    if (!open) return
    restoreFocus.current = target
    setOpen(false)
  }
  useEffect(() => {
    if (open) {
      closeButton.current?.focus()
      const desktop = window.matchMedia?.('(min-width: 851px)')
      const resize = () => {
        if (desktop?.matches) {
          restoreFocus.current = 'content'
          setOpen(false)
        }
      }
      desktop?.addEventListener('change', resize)
      return () => desktop?.removeEventListener('change', resize)
    }
    if (restoreFocus.current === 'menu') menuButton.current?.focus()
    if (restoreFocus.current === 'content')
      document.getElementById('content')?.focus()
    restoreFocus.current = null
  }, [open])
  const read = useCampus((state) => state.read)
  const storageError = useCampus((state) => state.storageError)
  useEffect(() => observeBrowser(useCampus.getState().refresh), [])
  const notices = useCampus((s) => s.notices)
  const unread = [...notifications, ...notices].filter(
    (n) => !read.includes(n.id),
  ).length
  const title =
    groups.flatMap((g) => g.items).find((i) => i.to === pathname)?.label ??
    (pathname.startsWith('/services/')
      ? 'Détails du service'
      : 'Page introuvable')
  return (
    <div className="shell">
      <a className="skip" href="#content" inert={open}>
        Aller au contenu
      </a>
      {open && (
        <button
          className="scrim"
          aria-label="Fermer le menu"
          tabIndex={-1}
          onClick={() => closeMenu('menu')}
        />
      )}
      <aside
        id="campus-navigation"
        role={open ? 'dialog' : undefined}
        aria-modal={open || undefined}
        aria-label={open ? 'Menu principal' : undefined}
        className={open ? 'sidebar open' : 'sidebar'}
        onKeyDown={(e) => {
          if (e.key === 'Escape') closeMenu('menu')
          if (!open || e.key !== 'Tab') return
          const links =
            e.currentTarget.querySelectorAll<HTMLElement>('a,button')
          const first = links[0],
            last = links[links.length - 1]
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
          }
        }}
      >
        <Link className="brand" to="/" onClick={() => closeMenu('content')}>
          <span>
            <Layers3 />
          </span>
          Smart Campus
        </Link>
        <button
          className="mobile close icon-btn"
          ref={closeButton}
          aria-label="Fermer le menu"
          onClick={() => closeMenu('menu')}
        >
          <X />
        </button>
        <nav aria-label="Navigation principale">
          {groups.map((group) => (
            <section key={group.title}>
              <h2>{group.title}</h2>
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  end={to === '/'}
                  key={to}
                  to={to}
                  onClick={() => closeMenu('content')}
                >
                  <Icon size={18} />
                  {label}
                  {to === '/notifications' && unread > 0 && (
                    <small>{unread}</small>
                  )}
                </NavLink>
              ))}
            </section>
          ))}
        </nav>
        <div className="sidebar-foot">
          <FlaskConical size={18} />
          <div>
            <strong>Campus de démonstration</strong>
            <span>Données fictives</span>
          </div>
        </div>
      </aside>
      <div className="workspace" inert={open}>
        <header className="top">
          <button
            aria-label="Ouvrir le menu"
            aria-expanded={open}
            ref={menuButton}
            aria-controls="campus-navigation"
            className="mobile icon-btn"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <PanelLeft className="desktop" size={17} />
          <span>Mon espace</span>
          <ChevronRight size={14} />
          <strong>{title}</strong>
          <div className="tools">
            <NetworkStatus />
            <Link
              className="bell"
              aria-label={'Notifications, ' + unread + ' non lues'}
              to="/notifications"
            >
              <Bell size={19} />
              {unread > 0 && <i />}
            </Link>
            <Link className="avatar" aria-label="Profil étudiant" to="/profil">
              EB
            </Link>
          </div>
        </header>
        <main id="content" tabIndex={-1} key={pathname}>
          {storageError && (
            <p role="alert">
              Stockage local indisponible. Les changements sont conservés pour
              cette session.
            </p>
          )}
          <PwaActions />
          <ContextBanner />
          <Outlet />
        </main>
      </div>
    </div>
  )
}

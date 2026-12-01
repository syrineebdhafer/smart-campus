import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { observeBrowser } from '../context/acquisition'
import { useEffect, useState } from 'react'
import {
  Layers3,
  Bell,
  Menu,
  X,
  ChevronRight,
  PanelLeft,
  FlaskConical,
} from 'lucide-react'
import {NetworkStatus,PwaActions} from './PwaStatus'
import { ContextBanner } from './AdaptiveCampus'
import { groups } from './navigation'
import { useCampus } from '../context/contextManager'
import { useTheme } from '../hooks/useTheme'
import { notifications } from '../data/campus'
export function Layout() {
  useTheme()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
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
      <a className="skip" href="#content">
        Aller au contenu
      </a>
      {open && (
        <button
          className="scrim"
          aria-label="Fermer le menu"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className={open ? 'sidebar open' : 'sidebar'}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      >
        <Link className="brand" to="/" onClick={() => setOpen(false)}>
          <span>
            <Layers3 />
          </span>
          Smart Campus
        </Link>
        <button
          className="mobile close icon-btn"
          aria-label="Fermer le menu"
          onClick={() => setOpen(false)}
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
                  onClick={() => setOpen(false)}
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
      <div className="workspace">
        <header className="top">
          <button
            aria-label="Ouvrir le menu"
            aria-expanded={open}
            className="mobile icon-btn"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <PanelLeft className="desktop" size={17} />
          <span>Mon espace</span>
          <ChevronRight size={14} />
          <strong>{title}</strong>
          <div className="tools"><NetworkStatus/>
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
          <PwaActions/><ContextBanner />
          <Outlet />
        </main>
      </div>
    </div>
  )
}

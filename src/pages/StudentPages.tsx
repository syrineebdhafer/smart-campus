import { DeclaredPreferences } from '../components/ContextFields'
import { Link } from 'react-router-dom'
import { Bell, Sparkles, Moon, Sun } from 'lucide-react'
import { PageTitle, EmptyState } from '../components/UI'
import { notifications, suggestions } from '../data/campus'
import { useCampus } from '../context/contextManager'
export function Recommendations() {
  return (
    <>
      <PageTitle
        title="Recommandations"
        description="Ces exemples illustrent les futures suggestions contextuelles."
      />
      <div className="service-grid">
        {suggestions.map((s) => (
          <article key={s.id} className="card detail">
            <span className="icon-tile blue">
              <Sparkles />
            </span>
            <h2>{s.title}</h2>
            <p>{s.reason}</p>
            <Link to={'/services/' + s.id}>Voir le service</Link>
          </article>
        ))}
      </div>
    </>
  )
}
export function Notifications() {
  const read = useCampus((state) => state.read)
  const markRead = useCampus((state) => state.markRead)
  return (
    <>
      <PageTitle
        title="Notifications"
        description="Les messages de démonstration du campus."
      />
      <div className="stack">
        {notifications.map((n) => (
          <article key={n.id} className="card detail">
            <span className="meta">
              <Bell size={16} />
              {read.includes(n.id) ? 'Lu' : 'Non lu'}
            </span>
            <h2>{n.title}</h2>
            <p>{n.body}</p>
            {!read.includes(n.id) && (
              <button className="secondary" onClick={() => markRead([n.id])}>
                Marquer comme lu
              </button>
            )}
          </article>
        ))}
      </div>
    </>
  )
}
export function Profile() {
  const theme = useCampus((state) => state.theme)
  const setTheme = useCampus((state) => state.setTheme)
  return (
    <>
      <PageTitle
        title="Profil et préférences"
        description="Personnalisez l’affichage de votre espace étudiant."
      />
      <section className="card detail">
        <span className="avatar">EB</span>
        <h2>Emma Ben Ali</h2>
        <p>Profil étudiant fictif · Campus Horizon</p>
        <fieldset>
          <legend>Thème de l’interface</legend>
          <div className="choices">
            {(
              [
                { id: 'light', name: 'Clair', icon: Sun },
                { id: 'dark', name: 'Sombre', icon: Moon },
              ] as const
            ).map(({ id, name, icon: Icon }) => (
              <button
                className="secondary"
                aria-pressed={theme === id}
                key={id}
                onClick={() => setTheme(id)}
              >
                <Icon size={17} />
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      </section>
      <DeclaredPreferences />
    </>
  )
}
export function Journal() {
  return (
    <>
      <PageTitle
        title="Journal des adaptations"
        description="Historique des décisions prises par le moteur d’adaptation."
      />
      <EmptyState
        title="Aucune adaptation enregistrée"
        description="Le moteur d’adaptation sera développé dans une prochaine phase. Modifier le scénario actualise uniquement les données simulées."
      />
    </>
  )
}
export function NotFound() {
  return (
    <>
      <EmptyState
        title="Page introuvable"
        description="Cette adresse ne correspond à aucune page du campus."
      />
      <Link to="/">Revenir au tableau de bord</Link>
    </>
  )
}

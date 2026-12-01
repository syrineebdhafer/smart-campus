import { RecommendationCard } from '../components/RecommendationDetails'
import { eligibilityLabels } from '../engines/recommendationEngine'
import { DeclaredPreferences } from '../components/ContextFields'
import { Link } from 'react-router-dom'
import { Bell, Moon, Sun } from 'lucide-react'
import { PageTitle, EmptyState } from '../components/UI'
import { notifications } from '../data/campus'
import { useCampus } from '../context/contextManager'
export function Recommendations() {
  const ranking = useCampus((s) => s.ranking)
  return (
    <>
      <PageTitle
        title="Recommandations"
        description="Les services du campus classés selon votre situation."
      />
      <div className="stack">
        {ranking.best ? (
          <RecommendationCard
            item={ranking.best}
            heading="Meilleur choix immédiat"
          />
        ) : (
          <EmptyState
            title="Aucune visite immédiate recommandée"
            description="Consultez les états ci-dessous ou modifiez votre besoin dans le profil ou le simulateur."
          />
        )}
        {ranking.alternatives.map((item) => (
          <RecommendationCard
            key={item.id}
            item={item}
            heading="Autre visite compatible"
          />
        ))}
        {ranking.items
          .filter((i) => i.eligibility !== 'now')
          .map((item) => (
            <RecommendationCard
              key={item.id}
              item={item}
              heading={eligibilityLabels[item.eligibility]}
            />
          ))}
      </div>
      <Link to="/services">Consulter tout l’annuaire</Link>
    </>
  )
}
export function Notifications() {
  const read = useCampus((state) => state.read)
  const notices = useCampus((s) => s.notices)
  const messages = [
    ...notifications,
    ...notices.map((e) => ({
      id: e.id,
      title: e.attribute + ' · ' + e.result,
      body:
        e.reason +
        ' (' +
        (e.mode === 'real' ? 'Mode réel' : 'Simulation') +
        ')',
    })),
  ]
  const markRead = useCampus((state) => state.markRead)
  return (
    <>
      <PageTitle
        title="Notifications"
        description="Messages du campus et alertes contextuelles de cette session."
      />
      <div className="stack">
        {messages.map((n) => (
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
  const theme = useCampus((state) => state.declaredTheme)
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
            <button
              className="secondary"
              aria-pressed={theme === null}
              onClick={() => setTheme(null)}
            >
              Automatique
            </button>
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
export function NotFound() {
  return (
    <>
      <EmptyState
        title="Page introuvable"
        heading="h1"
        description="Cette adresse ne correspond à aucune page du campus."
      />
      <Link to="/">Revenir au tableau de bord</Link>
    </>
  )
}

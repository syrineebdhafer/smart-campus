import { Link } from 'react-router-dom'
import { useCampus } from '../context/contextManager'
import { services } from '../data/campus'
import { campusHoursLabel } from '../data/adaptationConfig'
export function ContextBanner() {
  const view = useCampus((s) => s.view)
  const simulated=useCampus(s=>s.context.mode==='simulation')
  const realOffline=useCampus(s=>s.sensors.online===false)
  const closed = useCampus((s) => s.facts.campusOpen === false)
  return (
    <div className="context-banners" aria-live="polite">
      {realOffline&&<p>Réseau réel interrompu · L’application utilise ses ressources locales. Les informations distantes ne peuvent pas être actualisées.</p>}
      {simulated && view.offline && (
        <p>
          Mode dégradé · Connexion interrompue dans le scénario. L’annuaire, la carte et le
          simulateur restent accessibles.
        </p>
      )}
      {closed && (
        <p>Campus fermé selon le calendrier fictif · {campusHoursLabel}.</p>
      )}
    </div>
  )
}
export function ServiceInsight({ id }: { id: string }) {
  const service = useCampus((s) => s.view.services[id])
  return (
    <div className="service-insight">
      <strong>
        {service.status === 'Inconnu'
          ? 'Disponibilité inconnue'
          : service.status + ' · campus fictif'}
      </strong>
      {service.next && <span>Prochaine ouverture prévue · {service.next}</span>}
      {service.proximity && <span>{service.proximity} · plan simulé</span>}
      {service.crowdWarning && (
        <span className="crowd-warning">{service.crowdWarning}</span>
      )}
    </div>
  )
}
export function FeaturedServices() {
  const category = useCampus((s) => s.view.featured)
  if (!category) return null
  return (
    <section className="card detail featured">
      <h2>
        {category === 'Administration'
          ? 'Pour vos démarches administratives'
          : 'Pour vos révisions'}
      </h2>
      <div className="choices">
        {services
          .filter((s) => s.category === category)
          .map((s) => (
            <Link key={s.id} to={'/services/' + s.id}>
              {s.name}
            </Link>
          ))}
      </div>
    </section>
  )
}
export function VisitAction({ id }: { id: string }) {
  const allowed = useCampus(
    (s) =>
      s.view.services[id].visitAllowed &&
      s.network.routes[id].status !== 'unreachable',
  )
  const selected = useCampus((s) => s.visit === id)
  const select = useCampus((s) => s.selectVisit)
  return (
    <div className="visit">
      <button
        className="secondary"
        disabled={!allowed || selected}
        onClick={() => select(id)}
      >
        {selected ? 'Visite sélectionnée' : 'Choisir pour ma visite en cours'}
      </button>
      <small>
        {allowed
          ? 'Sélection locale pour cette session.'
          : 'La visite nécessite un service ouvert et disponible et un accès possible depuis le départ connu.'}
      </small>
    </div>
  )
}

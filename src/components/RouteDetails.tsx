import { Link } from 'react-router-dom'
import { passageName, campusGraph } from '../data/campusGraph'
import type { Route } from '../engines/navigationEngine'
export function RouteLink({ id }: { id: string }) {
  return (
    <Link className="secondary" to={'/carte?trajet=' + encodeURIComponent(id)}>
      Voir l’itinéraire
    </Link>
  )
}
export function ConstraintText({ route }: { route: Route }) {
  const closed = campusGraph.edges.filter(
    (e) => !e.open || route.constraints.closed.includes(e.id),
  )
  return (
    <p>
      {route.constraints.stepFree
        ? 'Trajet sans marches requis.'
        : 'Escaliers autorisés.'}{' '}
      {closed.length
        ? 'Passages fermés · ' + closed.map(passageName).join(', ')
        : 'Tous les passages sont ouverts.'}
    </p>
  )
}
export function RouteDetails({ route }: { route: Route }) {
  return (
    <section className="card detail" aria-live="polite">
      <h2>Itinéraire calculé</h2>
      <p>{route.reason}</p>
      <ConstraintText route={route} />
      {route.meters !== null && (
        <>
          <strong>
            {route.meters} m fictifs ·{' '}
            {route.minutes?.toLocaleString('fr-FR', {
              maximumFractionDigits: 2,
            })}{' '}
            min de marche estimées
          </strong>
          <ol className="walk-steps">
            {route.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}

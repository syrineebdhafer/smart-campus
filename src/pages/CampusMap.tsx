import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { PageTitle } from '../components/UI'
import { CampusPlan } from '../components/CampusPlan'
import { ServiceInsight } from '../components/AdaptiveCampus'
import { RouteDetails } from '../components/RouteDetails'
import { campusGraph } from '../data/campusGraph'
import { services } from '../data/campus'
import { useCampus } from '../context/contextManager'
export function CampusMap() {
  const [params, setParams] = useSearchParams()
  const query = params.get('trajet'),
    location = params.get('lieu')
  const destination = useCampus((s) => s.destination),
    route = useCampus((s) => s.route),
    network = useCampus((s) => s.network),
    manual = useCampus((s) => s.manualOrigin)
  const contextPlace = useCampus((s) => s.context.spatial.placeId.value)
  const setDestination = useCampus((s) => s.setDestination),
    setOrigin = useCampus((s) => s.setOrigin)
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    if (query && services.some((s) => s.id === query)) setDestination(query)
    else if (location || query) setDestination(null)
  }, [query, location, setDestination])
  const selected = destination ?? location
  const place = services.find((s) => s.id === selected)
  const invalid =
    (query && !services.some((s) => s.id === query)) ||
    (location && !services.some((s) => s.id === location))
  function choose(id: string) {
    setDestination(id || null)
    setParams(id ? { trajet: id } : {})
  }
  return (
    <>
      <PageTitle
        title="Carte du campus"
        description="Préparez votre trajet à pied sur le plan fictif du campus Horizon."
      />
      <div className="stack">
        <section className="card detail">
          <div className="field-grid">
            <label>
              Point de départ
              <select
                value={manual ?? ''}
                onChange={(e) => setOrigin(e.target.value || null)}
              >
                <option value="">
                  {contextPlace
                    ? 'Suivre le bâtiment du scénario'
                    : 'Choisir un départ sur le campus'}
                </option>
                {campusGraph.vertices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Bâtiment affiché
              <select
                value={place?.id ?? ''}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Choisir une destination</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {invalid && <p role="alert">Bâtiment inconnu sur le plan.</p>}
          <div className="map-stage">
            <CampusPlan
              selected={place?.id}
              route={route}
              network={network}
              zoom={zoom}
            />
          </div>
          <div className="map-key">
            {[
              'Passage ouvert',
              'Escaliers',
              'Passage fermé',
              'Itinéraire',
              'D · Départ',
              'A · Arrivée',
            ].map((label, i) => (
              <span key={label}>
                <i className={'key-' + i} />
                {label}
              </span>
            ))}
          </div>
          <div className="choices">
            <button
              className="secondary"
              disabled={zoom >= 2}
              onClick={() => setZoom((z) => z + 0.25)}
            >
              Agrandir
            </button>
            <button className="secondary" onClick={() => setZoom(1)}>
              Recentrer
            </button>
            <button
              className="secondary"
              disabled={!destination}
              onClick={() => choose('')}
            >
              Effacer l’itinéraire
            </button>
          </div>
          {place && (
            <>
              <h2>{place.name}</h2>
              <ServiceInsight id={place.id} />
              <p>
                {place.building} · {place.category}. Le trajet mène à
                l’emplacement du bâtiment.
              </p>
              <Link to={'/services/' + place.id}>
                Consulter la fiche du service
              </Link>
              {!destination && (
                <button className="secondary" onClick={() => choose(place.id)}>
                  Voir l’itinéraire
                </button>
              )}
            </>
          )}
        </section>
        {route && <RouteDetails route={route} />}
      </div>
    </>
  )
}

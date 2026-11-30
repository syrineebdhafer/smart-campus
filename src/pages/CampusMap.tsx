import { useSearchParams, Link } from 'react-router-dom'
import { PageTitle } from '../components/UI'
import { CampusPlan } from '../components/CampusPlan'
import { services } from '../data/campus'
export function CampusMap() {
  const [params, setParams] = useSearchParams()
  const id = params.get('lieu')
  const place = services.find((s) => s.id === id) ?? services[0]
  return (
    <>
      <PageTitle
        title="Carte du campus"
        description="Repérez les bâtiments sur le plan fictif du campus Horizon."
      />
      <section className="card detail">
        <label>
          Bâtiment affiché
          <select
            value={place.id}
            onChange={(e) => setParams({ lieu: e.target.value })}
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        {id && place.id !== id && (
          <p role="alert">Lieu inconnu. La bibliothèque est affichée.</p>
        )}
        <div className="map-stage">
          <CampusPlan selected={place.id} />
        </div>
        <h2>{place.name}</h2>
        <p>
          {place.building} · {place.category}
        </p>
        <Link to={'/services/' + place.id}>Consulter la fiche du service</Link>
      </section>
    </>
  )
}

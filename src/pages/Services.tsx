import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Search,
  MapPin,
  Clock3,
  BookOpen,
  Utensils,
  Monitor,
  Landmark,
} from 'lucide-react'
import { services } from '../data/campus'
import { PageTitle, EmptyState } from '../components/UI'
const serviceIcons = [BookOpen, Utensils, Monitor, Landmark]
export function Services() {
  const [query, setQuery] = useState('')
  const results = services.filter((s) =>
    (s.name + ' ' + s.category)
      .toLocaleLowerCase('fr')
      .includes(query.trim().toLocaleLowerCase('fr')),
  )
  return (
    <>
      <PageTitle
        title="Services universitaires"
        description="L’annuaire des services fictifs du campus Horizon."
      />
      <label className="search">
        <Search size={18} />
        <input
          aria-label="Rechercher un service"
          placeholder="Rechercher un service ou une catégorie"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="service-grid">
        {results.map((s) => {
          const Icon = serviceIcons[services.indexOf(s)]
          return (
            <Link to={'/services/' + s.id} className="card service" key={s.id}>
              <span className="icon-tile blue">
                <Icon />
              </span>
              <small>{s.category}</small>
              <h2>{s.name}</h2>
              <p>{s.description}</p>
              <span className="meta">
                <MapPin size={16} />
                {s.building}
              </span>
            </Link>
          )
        })}
      </div>
      {!results.length && (
        <EmptyState
          title="Aucun service trouvé"
          description="Essayez une autre recherche."
        />
      )}
    </>
  )
}
export function ServiceDetails() {
  const { id } = useParams()
  const s = services.find((s) => s.id === id)
  if (!s)
    return (
      <>
        <EmptyState
          title="Service introuvable"
          description="Ce service ne figure pas dans l’annuaire."
        />
        <Link to="/services">Retour aux services</Link>
      </>
    )
  const Icon = serviceIcons[services.indexOf(s)]
  return (
    <>
      <Link to="/services">Tous les services</Link>
      <PageTitle
        title={s.name}
        description={s.category + ' · Service fictif'}
      />
      <section className="card detail">
        <span className="icon-tile blue">
          <Icon />
        </span>
        <p>{s.description}</p>
        <p className="meta">
          <MapPin size={18} />
          {s.building}
        </p>
        <p className="meta">
          <Clock3 size={18} />
          Horaires indicatifs · {s.hours}
        </p>
        <Link className="primary" to={'/carte?lieu=' + s.id}>
          Localiser sur la carte
        </Link>
      </section>
    </>
  )
}

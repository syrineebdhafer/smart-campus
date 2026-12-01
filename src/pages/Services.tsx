import { RouteLink } from '../components/RouteDetails'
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
import {
  DirectoryScore,
  ScoreDetails,
  AlternativeNote,
} from '../components/RecommendationDetails'
import { ServiceInsight, VisitAction } from '../components/AdaptiveCampus'
import { useCampus } from '../context/contextManager'
import { services } from '../data/campus'
import { PageTitle, EmptyState } from '../components/UI'
const serviceIcons = [BookOpen, Utensils, Monitor, Landmark]
export function Services() {
  const [query, setQuery] = useState('')
  const category = useCampus((s) => s.view.featured)
  const ranking = useCampus((s) => s.ranking)
  const positions = new Map(ranking.immediate.map((item, i) => [item.id, i]))
  const results = services.filter((s) =>
    (s.name + ' ' + s.category)
      .toLocaleLowerCase('fr')
      .includes(query.trim().toLocaleLowerCase('fr')),
  )
  results.sort(
    (a, b) =>
      (positions.get(a.id) ?? Infinity) - (positions.get(b.id) ?? Infinity) ||
      Number(b.category === category) - Number(a.category === category),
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
            <article className="card service" key={s.id}>
              <span className="icon-tile blue">
                <Icon />
              </span>
              <small>{s.category}</small>
              <h2>
                <Link to={'/services/' + s.id}>{s.name}</Link>
              </h2>
              {s.category === category && (
                <span className="chip">Mis en avant</span>
              )}
              <DirectoryScore id={s.id} />
              <p>{s.description}</p>
              <ServiceInsight id={s.id} />
              <span className="meta">
                <MapPin size={16} />
                {s.building}
              </span>
              <RouteLink id={s.id} />
            </article>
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
  const ranking = useCampus((state) => state.ranking)
  const item = ranking.items.find((i) => i.id === id)
  if (!s || !item)
    return (
      <>
        <EmptyState
          title="Service introuvable"
          heading="h1"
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
        <ServiceInsight id={s.id} />
        <p>
          {item.reason} {item.access}
        </p>
        <ScoreDetails item={item} />
        <AlternativeNote item={item} ranking={ranking} />
        <VisitAction id={s.id} />
        <RouteLink id={s.id} />
        <Link className="primary" to={'/carte?lieu=' + s.id}>
          Localiser sur la carte
        </Link>
      </section>
    </>
  )
}

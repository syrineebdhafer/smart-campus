import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Map,
  MapPin,
  Clock3,
  GraduationCap,
  SlidersHorizontal,
  Sparkles,
  BookOpen,
  Utensils,
  ChevronRight,
  Compass,
} from 'lucide-react'
import { CampusPlan } from '../components/CampusPlan'
import { useCampus } from '../context/contextManager'
import { services, suggestions } from '../data/campus'
import { ContextOverview } from '../components/ContextOverview'
export function Dashboard() {
  const context = useCampus((state) => state.context)
  const simulated = context.mode === 'simulation'
  const place = services.find((s) => s.id === context.spatial.placeId.value)
  const date = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(context.temporal.date.value + 'T12:00:00'))
  return (
    <>
      <div className="dashboard-title">
        <div className="page-title">
          <h1>Tableau de bord</h1>
          <p>Votre campus en un coup d’œil.</p>
        </div>
        <span className="date">
          <CalendarDays size={15} />
          {date}
        </span>
      </div>
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-tag">
            <span /> Campus Horizon
          </span>
          <h2>Bienvenue sur le campus</h2>
          <p>
            Retrouvez vos services, explorez le campus et consultez votre
            contexte d’utilisation.
          </p>
          <Link className="primary" to="/carte">
            <Map size={16} />
            Explorer la carte
          </Link>
        </div>
        <div className="hero-art">
          <CampusPlan selected={place?.id} />
        </div>
      </section>
      <div className="section-head">
        <h2>
          Mon contexte{' '}
          <span className="chip">{simulated ? 'Simulé' : 'Réel'}</span>
        </h2>
        <Link to="/simulateur">
          <SlidersHorizontal size={15} /> Modifier le contexte
        </Link>
      </div>
      <div className="metrics">
        {[
          {
            icon: MapPin,
            label: 'Localisation',
            value: place?.name ?? 'Lieu inconnu',
            foot: place?.building ?? 'Bâtiment indisponible',
            color: 'blue',
          },
          {
            icon: Clock3,
            label: simulated ? 'Heure du scénario' : 'Heure locale',
            value: context.temporal.time.value?.replace(':', ' h '),
            foot: simulated ? 'Horloge simulée' : 'Horloge du navigateur',
            color: 'amber',
          },
          {
            icon: GraduationCap,
            label: 'Activité en cours',
            value: context.user.activity.value ?? 'Non renseignée',
            foot: 'Profil étudiant',
            color: 'green',
          },
        ].map(({ icon: Icon, label, value, foot, color }) => (
          <article className="card metric" key={label}>
            <div className="metric-label">
              <span className={'icon-tile ' + color}>
                <Icon size={19} />
              </span>
              {label}
            </div>
            <h3>{value}</h3>
            <p>{foot}</p>
          </article>
        ))}
      </div>
      <div className="lower">
        <section className="card">
          <div className="card-head">
            <h2>
              <Sparkles size={19} />
              Recommandations
            </h2>
            <Link to="/recommandations">Tout voir</Link>
          </div>
          <p className="card-note">Exemples de suggestions contextuelles</p>
          {suggestions.map((s, i) => {
            const Icon = i ? Utensils : BookOpen
            return (
              <Link className="row" key={s.id} to={'/services/' + s.id}>
                <span className={'icon-tile ' + (i ? 'amber' : 'blue')}>
                  <Icon size={18} />
                </span>
                <div>
                  <strong>{s.title}</strong>
                  <span>{s.reason}</span>
                </div>
                <ChevronRight size={16} />
              </Link>
            )
          })}
        </section>
        <section className="card">
          <div className="card-head">
            <h2>
              <Compass size={19} />
              Accès rapide
            </h2>
          </div>
          {[
            {
              to: '/services',
              label: 'Services universitaires',
              note: 'Consulter l’annuaire',
              icon: GraduationCap,
            },
            {
              to: '/simulateur',
              label: 'Simulateur de contexte',
              note: 'Configurer un scénario',
              icon: SlidersHorizontal,
            },
          ].map(({ to, label, note, icon: Icon }) => (
            <Link key={to} className="row" to={to}>
              <span className="icon-tile muted">
                <Icon size={18} />
              </span>
              <div>
                <strong>{label}</strong>
                <span>{note}</span>
              </div>
              <ChevronRight size={16} />
            </Link>
          ))}
        </section>
      </div>
      <ContextOverview />
    </>
  )
}

import type { Datum, Source, Theme } from '../types/campus'
import { services } from '../data/campus'
import { useCampus } from '../context/contextManager'
const sources: Record<Source, string> = {
  real: 'Réelle',
  simulated: 'Simulée',
  declared: 'Déclarée',
  unavailable: 'Indisponible',
}
const themeLabel = (v: Theme) => (v === 'dark' ? 'Sombre' : 'Clair')
function Reading<T>({
  label,
  data,
  format,
}: {
  label: string
  data: Datum<T>
  format?: (v: T) => string
}) {
  return (
    <div className="reading">
      <dt>{label}</dt>
      <dd>
        {data.source === 'unavailable'
          ? '—'
          : format
            ? format(data.value)
            : String(data.value)}{' '}
        <small>{sources[data.source]}</small>
      </dd>
    </div>
  )
}
export function ContextOverview() {
  const serviceViews = useCampus((s) => s.view.services)
  const c = useCampus((s) => s.context)
  return (
    <section className="card detail overview">
      <h2>Observations du contexte</h2>
      <p>
        Mode {c.mode === 'real' ? 'réel' : 'simulation'} · Dernière mise à jour{' '}
        <time dateTime={c.updatedAt}>
          {new Date(c.updatedAt).toLocaleString('fr-FR')}
        </time>
      </p>
      <div className="observation-grid">
        <section>
          <h3>Utilisateur</h3>
          <dl>
            <Reading label="Profil" data={c.user.profile} />
            <Reading
              label="Thème choisi"
              data={c.user.theme}
              format={themeLabel}
            />
            <Reading label="Activité" data={c.user.activity} />
            <Reading label="Besoin" data={c.user.need} />
            <Reading label="Accessibilité" data={c.user.accessibility} />
          </dl>
        </section>
        <section>
          <h3>Espace</h3>
          <dl>
            <Reading
              label="Position géographique"
              data={c.spatial.position}
              format={(p) =>
                p.latitude.toFixed(4) +
                '°, ' +
                p.longitude.toFixed(4) +
                '° (± ' +
                Math.round(p.accuracy) +
                ' m)'
              }
            />
            <Reading
              label="Lieu du scénario"
              data={c.spatial.placeId}
              format={(id) => services.find((s) => s.id === id)!.name}
            />
            <Reading label="Bâtiment" data={c.spatial.building} />
            <Reading label="Zone" data={c.spatial.zone} />
          </dl>
        </section>
        <section>
          <h3>Temps</h3>
          <dl>
            <Reading
              label="Date"
              data={c.temporal.date}
              format={(v) =>
                new Date(v + 'T12:00:00').toLocaleDateString('fr-FR')
              }
            />
            <Reading label="Heure" data={c.temporal.time} />
            <Reading label="Jour" data={c.temporal.weekday} />
            <Reading label="Période" data={c.temporal.period} />
          </dl>
        </section>
        <section>
          <h3>Équipement</h3>
          <dl>
            <Reading
              label="Connexion"
              data={c.technical.online}
              format={(v) => (v ? 'En ligne' : 'Hors ligne')}
            />
            <Reading
              label="Largeur de fenêtre"
              data={c.technical.width}
              format={(v) => v + ' px'}
            />
            <Reading
              label="Hauteur de fenêtre"
              data={c.technical.height}
              format={(v) => v + ' px'}
            />
            <Reading label="Dispositif" data={c.technical.device} />
            <Reading
              label="Thème système"
              data={c.technical.systemTheme}
              format={themeLabel}
            />
          </dl>
        </section>
        <section>
          <h3>Environnement</h3>
          <dl>
            <Reading
              label="Luminosité ambiante"
              data={c.environmental.lightPercent}
              format={(v) => v + ' %'}
            />
            {services.map((s) => (
              <div key={s.id}>
                <dt className="service-name">{s.name}</dt>
                <dd>
                  <dl>
                    <Reading
                      label="Affluence"
                      data={c.environmental.services[s.id].crowdPercent}
                      format={(v) => v + ' %'}
                    />
                    <Reading
                      label="Disponibilité du scénario"
                      data={c.environmental.services[s.id].available}
                      format={(v) =>
                        v
                          ? 'Disponible'
                          : serviceViews[s.id].status === 'Fermé'
                            ? 'Fermé'
                            : 'Indisponible'
                      }
                    />
                  </dl>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </section>
  )
}

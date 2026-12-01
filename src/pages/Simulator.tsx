import { ConstraintText } from '../components/RouteDetails'
import { comparisonReason, routeLabel } from '../engines/navigationEvents'
import { campusGraph, passageName, vertexName } from '../data/campusGraph'
import {OfflineReadiness} from '../components/PwaStatus'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, SlidersHorizontal } from 'lucide-react'
import { useCampus } from '../context/contextManager'
import {
  initialScenario,
  presets,
  readScenario,
} from '../simulation/contextSimulator'
import { services } from '../data/campus'
import {
  activities,
  needs,
  accessibilityOptions,
  devices,
} from '../types/campus'
import type { Scenario } from '../types/campus'
import { RankingComparison } from '../components/RecommendationDetails'
import { ChangeList } from './Journal'
import {
  simulatedCrowd,
  simulatedLight,
  thresholds,
} from '../data/adaptationConfig'
import { Choice } from '../components/ContextFields'
import { PageTitle } from '../components/UI'

export function Simulator() {
  const scenario = useCampus((s) => s.scenario)
  const routePair = useCampus((s) => s.routeComparison)
  const dest = useCampus((s) => s.destination)
  const comparison = useCampus((s) => s.comparison)
  const facts = useCampus((s) => s.facts)
  const view = useCampus((s) => s.view)
  const locating = useCampus((s) => s.locating)
  const geoStatus = useCampus((s) => s.geoStatus)
  const [draft, setDraft] = useState(scenario ?? initialScenario)
  const [preset, setPreset] = useState('')
  const [message, setMessage] = useState('')
  const { setContext, returnReal, resetContext, requestPosition } =
    useCampus.getState()
  function edit<K extends keyof Scenario>(key: K, value: Scenario[K]) {
    setDraft({ ...draft, [key]: value })
    setPreset('')
    setMessage('')
  }
  return (
    <>
      <PageTitle
        title="Simulateur de contexte"
        description="Observez le navigateur ou rejouez une situation étudiante sur le campus Horizon."
      />
      <div className="stack">
        <section className="card detail">
          <span className="chip">
            Mode actif · {scenario ? 'Simulation' : 'Réel'}
          </span>
          <h2>
            {scenario ? 'Scénario en cours' : 'Acquisition du navigateur'}
          </h2>
          {scenario ? (
            <button
              className="secondary"
              onClick={() => {
                returnReal()
                setMessage('Contexte réel actualisé.')
              }}
            >
              Revenir au contexte réel
            </button>
          ) : (
            <>
              <p>
                La position géographique est facultative et reste en mémoire
                pour cette session. Les bâtiments du campus sont fictifs.
              </p>
              <div className="choices">
                <button
                  className="secondary"
                  disabled={locating}
                  onClick={requestPosition}
                >
                  <MapPin size={16} />
                  Demander ma position
                </button>
                <Link to="/profil">Modifier mes préférences</Link>
              </div>
              <span role="status">{geoStatus}</span>
            </>
          )}
        </section>
        <form
          className="card detail scenario-form"
          onSubmit={(e) => {
            e.preventDefault()
            const valid = readScenario(draft)
            if (!valid) {
              setMessage('Vérifiez les paramètres du scénario.')
              return
            }
            setContext(valid)
            setMessage('Scénario appliqué. Le tableau de bord est à jour.')
          }}
        >
          <h2>
            <SlidersHorizontal size={18} />
            Préparer une simulation
          </h2>
          <p>Les paramètres prennent effet à l’application du scénario.</p>
          <label>
            Scénario prédéfini
            <select
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value)
                const item = presets.find((p) => p.name === e.target.value)
                if (item) setDraft(item.scenario)
                setMessage('')
              }}
            >
              <option value="">Personnalisé</option>
              {presets.map((p) => (
                <option key={p.name}>{p.name}</option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>Lieu et temps</legend>
            <div className="field-grid">
              <label>
                Localisation
                <select
                  value={draft.placeId}
                  onChange={(e) => edit('placeId', e.target.value)}
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Date du scénario
                <input
                  type="date"
                  required
                  value={draft.date}
                  onChange={(e) => edit('date', e.target.value)}
                />
              </label>
              <label>
                Heure du scénario
                <input
                  type="time"
                  required
                  value={draft.time}
                  onChange={(e) => edit('time', e.target.value)}
                />
              </label>
            </div>
          </fieldset>
          <fieldset>
            <legend>Situation étudiante</legend>
            <div className="field-grid">
              <Choice
                label="Activité"
                value={draft.activity}
                options={activities}
                onChange={(v) => edit('activity', v)}
              />
              <Choice
                label="Besoin étudiant"
                value={draft.need}
                options={needs}
                onChange={(v) => edit('need', v)}
              />
              <Choice
                label="Accessibilité simulée"
                value={draft.accessibility}
                options={accessibilityOptions}
                onChange={(v) => edit('accessibility', v)}
              />
            </div>
          </fieldset>
          <fieldset>
            <legend>Environnement et équipement</legend>
            <div className="field-grid">
              <label>
                Luminosité simulée ·{' '}
                {draft.lightPercent ?? simulatedLight[draft.light]} %
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={draft.lightPercent ?? simulatedLight[draft.light]}
                  onChange={(e) => {
                    const value = Number(e.target.value)
                    setDraft({
                      ...draft,
                      lightPercent: value,
                      light:
                        value < thresholds.darkBelow
                          ? 'Faible'
                          : value > thresholds.lightAbove
                            ? 'Forte'
                            : 'Modérée',
                    })
                    setPreset('')
                    setMessage('')
                  }}
                />
              </label>
              <Choice
                label="Connexion simulée"
                value={draft.online ? 'En ligne' : 'Hors ligne'}
                options={['En ligne', 'Hors ligne']}
                onChange={(v) => edit('online', v === 'En ligne')}
              />
              {!draft.online&&<OfflineReadiness/>}
              <Choice
                label="Dispositif simulé"
                value={draft.device}
                options={devices}
                onChange={(v) => edit('device', v)}
              />
            </div>
          </fieldset>
          <fieldset>
            <legend>Contraintes de navigation</legend>
            <p>
              {dest
                ? 'Destination sélectionnée · ' +
                  vertexName(dest) +
                  '. Elle sera conservée.'
                : draft.routeDestination
                  ? 'Destination du scénario · ' +
                    vertexName(draft.routeDestination)
                  : 'Choisissez une destination sur la carte pour suivre un trajet.'}
            </p>
            <label>
              <input
                type="checkbox"
                checked={!!draft.routeStepFree}
                onChange={(e) => edit('routeStepFree', e.target.checked)}
              />
              Simuler un trajet sans marches
            </label>
            <p>La préférence sans marches du profil reste prioritaire.</p>
            <details>
              <summary>
                Passages à fermer ({draft.closedPassages?.length ?? 0})
              </summary>
              {campusGraph.edges.map((edge) => (
                <label key={edge.id}>
                  <input
                    type="checkbox"
                    checked={draft.closedPassages?.includes(edge.id) ?? false}
                    onChange={(e) =>
                      edit(
                        'closedPassages',
                        e.target.checked
                          ? [...(draft.closedPassages ?? []), edge.id]
                          : (draft.closedPassages ?? []).filter(
                              (id) => id !== edge.id,
                            ),
                      )
                    }
                  />
                  {passageName(edge)}
                </label>
              ))}
            </details>
          </fieldset>
          <fieldset>
            <legend>Services du campus</legend>
            {services.map((s) => {
              const status = draft.services[s.id]
              return (
                <div key={s.id} className="service-status">
                  <strong>{s.name}</strong>
                  <label>
                    Affluence · {s.name} ·{' '}
                    {status.crowdPercent ?? simulatedCrowd[status.crowd]} %
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={
                        status.crowdPercent ?? simulatedCrowd[status.crowd]
                      }
                      onChange={(e) => {
                        const value = Number(e.target.value)
                        edit('services', {
                          ...draft.services,
                          [s.id]: {
                            ...status,
                            crowdPercent: value,
                            crowd:
                              value > thresholds.crowdAbove
                                ? 'Saturée'
                                : value >= thresholds.mediumCrowd
                                  ? 'Modérée'
                                  : 'Faible',
                          },
                        })
                      }}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={status.available}
                      onChange={(e) =>
                        edit('services', {
                          ...draft.services,
                          [s.id]: { ...status, available: e.target.checked },
                        })
                      }
                    />
                    Disponible · {s.building}
                  </label>
                </div>
              )
            })}
          </fieldset>
          <div className="choices">
            <button className="primary">Appliquer le scénario</button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                resetContext()
                setDraft(initialScenario)
                setPreset('')
                setMessage('Simulation réinitialisée. Le mode réel est actif.')
              }}
            >
              Réinitialiser
            </button>
            <Link to="/">Voir le tableau de bord</Link>
          </div>
          <div role="status">{message}</div>
        </form>
        {scenario && (
          <section className="card detail">
            <h2>Scénario appliqué</h2>
            <p>
              {scenario.date} · {scenario.time} · {facts.place} ·{' '}
              {facts.activity} · {facts.need}
            </p>
            <p>
              {facts.light} % de luminosité ·{' '}
              {facts.online ? 'En ligne' : 'Hors ligne'} · {facts.device} ·
              Accessibilité · {facts.accessibility}
            </p>
            <ul>
              {facts.services.map((s) => (
                <li key={s.id}>
                  {s.name} · {s.crowd} % d’affluence ·{' '}
                  {scenario.services[s.id].available
                    ? 'Disponible dans le scénario'
                    : 'Indisponible dans le scénario'}{' '}
                  · État interprété · {s.state}
                </li>
              ))}
            </ul>
            <h3>Adaptations en vigueur</h3>
            <ul>
              {Object.entries(view.effects)
                .filter(([, e]) => e.rule && e.rule !== 'R04')
                .map(([key, e]) => (
                  <li key={key}>
                    {e.rule} · {e.attribute} · {e.result}. {e.reason}
                  </li>
                ))}
            </ul>
            <p>
              {view.effects.theme.result} · {view.effects.theme.reason}
            </p>
            {routePair && (
              <section>
                <h3>Itinéraire avant et après</h3>
                <p>Avant · {routeLabel(routePair.before)}</p>
                <p>Après · {routeLabel(routePair.after)}</p>
                {routePair.before?.meters != null &&
                  routePair.after?.meters != null && (
                    <p>
                      Variation ·{' '}
                      {routePair.after.meters - routePair.before.meters} m
                      fictifs
                    </p>
                  )}
                {routePair.after && (
                  <>
                    <ConstraintText route={routePair.after} />
                    <p>
                      {comparisonReason(routePair.before, routePair.after)}{' '}
                      {routePair.after.reason}
                    </p>
                    <Link to={'/carte?trajet=' + routePair.after.destination}>
                      Voir l’itinéraire
                    </Link>
                  </>
                )}
              </section>
            )}
            <RankingComparison />
            <h3>Avant et après l’application</h3>
            {comparison?.length ? (
              <ChangeList entries={comparison} />
            ) : (
              <p>
                {comparison
                  ? 'Les décisions visibles sont identiques.'
                  : 'Scénario restauré. Le comparatif commence à la prochaine application.'}
              </p>
            )}
          </section>
        )}
      </div>
    </>
  )
}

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
  crowds,
  lightLevels,
} from '../types/campus'
import type { Scenario } from '../types/campus'
import { Choice } from '../components/ContextFields'
import { PageTitle } from '../components/UI'

export function Simulator() {
  const scenario = useCampus((s) => s.scenario)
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
              <Choice
                label="Luminosité"
                value={draft.light}
                options={lightLevels}
                onChange={(v) => edit('light', v)}
              />
              <Choice
                label="Connexion simulée"
                value={draft.online ? 'En ligne' : 'Hors ligne'}
                options={['En ligne', 'Hors ligne']}
                onChange={(v) => edit('online', v === 'En ligne')}
              />
              <Choice
                label="Dispositif simulé"
                value={draft.device}
                options={devices}
                onChange={(v) => edit('device', v)}
              />
            </div>
          </fieldset>
          <fieldset>
            <legend>Services du campus</legend>
            {services.map((s) => {
              const status = draft.services[s.id]
              return (
                <div key={s.id} className="service-status">
                  <strong>{s.name}</strong>
                  <Choice
                    label={'Affluence · ' + s.name}
                    value={status.crowd}
                    options={crowds}
                    onChange={(crowd) =>
                      edit('services', {
                        ...draft.services,
                        [s.id]: { ...status, crowd },
                      })
                    }
                  />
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
      </div>
    </>
  )
}

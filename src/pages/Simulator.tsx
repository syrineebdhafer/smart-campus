import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageTitle } from '../components/UI'
import { useCampus } from '../context/contextManager'
import { services } from '../data/campus'
import { isContext } from '../simulation/contextSimulator'
import type { Activity } from '../types/campus'
export function Simulator() {
  const { context, setContext } = useCampus()
  const [draft, setDraft] = useState(context)
  const [message, setMessage] = useState('')
  return (
    <>
      <PageTitle
        title="Simulateur de contexte"
        description="Choisissez les données fictives à afficher sur le tableau de bord."
      />
      <form
        className="card detail form"
        onChange={() => setMessage('')}
        onSubmit={(e) => {
          e.preventDefault()
          if (!isContext(draft)) {
            setMessage('Vérifiez les valeurs du scénario.')
            return
          }
          setContext(draft)
          setMessage('Scénario appliqué. Le tableau de bord est à jour.')
        }}
      >
        <h2>Paramètres du scénario</h2>
        <label>
          Localisation
          <select
            value={draft.placeId}
            onChange={(e) => setDraft({ ...draft, placeId: e.target.value })}
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Heure du scénario
          <input
            type="time"
            required
            value={draft.time}
            onChange={(e) => setDraft({ ...draft, time: e.target.value })}
          />
        </label>
        <label>
          Activité
          <select
            value={draft.activity}
            onChange={(e) =>
              setDraft({ ...draft, activity: e.target.value as Activity })
            }
          >
            {['Études', 'Pause', 'Déplacement'].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <div className="choices">
          <button className="primary">Appliquer le scénario</button>
          <Link to="/">Voir le tableau de bord</Link>
        </div>
        <div role="status">{message}</div>
      </form>
    </>
  )
}

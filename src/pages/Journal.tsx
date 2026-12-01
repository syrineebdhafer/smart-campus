import { navigationEvents } from '../engines/navigationEvents'
import { useState } from 'react'
import { PageTitle, EmptyState } from '../components/UI'
import { useCampus } from '../context/contextManager'
import {
  recommendationEvents,
  type JournalEntry,
} from '../engines/recommendationEngine'
import { rules } from '../engines/adaptationEngine'
export function ChangeList({ entries }: { entries: JournalEntry[] }) {
  return (
    <ol className="stack change-list">
      {entries.map((e) => (
        <li className="card detail" key={e.id}>
          <span className="meta">
            {e.rule} · {e.category} ·{' '}
            {e.mode === 'real' ? 'Réel' : 'Simulation'} ·{' '}
            {new Date(e.timestamp).toLocaleString('fr-FR')}
          </span>
          <h3>{e.attribute}</h3>
          <p>
            {e.before} → {e.input}
          </p>
          <strong>
            {e.previousResult} → {e.result}
          </strong>
          <p>{e.reason}</p>
        </li>
      ))}
    </ol>
  )
}
export function Journal() {
  const journal = useCampus((s) => s.journal)
  const clear = useCampus((s) => s.clearJournal)
  const [rule, setRule] = useState(''),
    [category, setCategory] = useState(''),
    [mode, setMode] = useState('')
  const entries = journal.filter(
    (e) =>
      (!rule || e.rule === rule) &&
      (!category || e.category === category) &&
      (!mode || e.mode === mode),
  )
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(entries, null, 2)], {
        type: 'application/json',
      }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'adaptations-campus.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <>
      <PageTitle
        title="Journal des adaptations"
        description="Décisions de cette session, de la plus récente à la plus ancienne."
      />
      <section className="card detail">
        <div className="field-grid">
          <label>
            Règle
            <select value={rule} onChange={(e) => setRule(e.target.value)}>
              <option value="">Toutes les règles</option>
              {Object.entries({
                ...recommendationEvents,
                ...navigationEvents,
              }).map(([id, name]) => (
                <option key={id} value={id}>
                  {id} · {name}
                </option>
              ))}
              {Object.entries(rules)
                .filter(([id]) => id !== 'R15')
                .map(([id, [name]]) => (
                  <option key={id} value={id}>
                    {id} · {name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Catégorie
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Toutes les catégories</option>
              <option>Recommandations</option>
              <option>Navigation</option>
              {[...new Set(Object.values(rules).map((r) => r[1]))]
                .filter((c) => c !== 'Journal')
                .map((c) => (
                  <option key={c}>{c}</option>
                ))}
            </select>
          </label>
          <label>
            Mode
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="">Tous les modes</option>
              <option value="real">Réel</option>
              <option value="simulation">Simulation</option>
            </select>
          </label>
        </div>
        <div className="choices">
          <button
            className="secondary"
            disabled={!entries.length}
            onClick={download}
          >
            Exporter la sélection en JSON
          </button>
          <button
            className="secondary"
            disabled={!journal.length}
            onClick={clear}
          >
            Réinitialiser le journal
          </button>
        </div>
      </section>
      {entries.length ? (
        <ChangeList entries={entries} />
      ) : (
        <EmptyState
          title="Aucune adaptation à afficher"
          description="Les décisions correspondant aux filtres apparaîtront ici."
        />
      )}
    </>
  )
}

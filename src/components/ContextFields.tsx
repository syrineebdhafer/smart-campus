import { useCampus } from '../context/contextManager'
import { activities, needs, accessibilityOptions } from '../types/campus'

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly T[]
  onChange: (value: T) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}
export function DeclaredPreferences() {
  const preferences = useCampus((s) => s.preferences)
  const save = useCampus((s) => s.setPreferences)
  const empty = 'Non renseigné'
  return (
    <section className="card detail form">
      <h2>Contexte déclaré</h2>
      <p>Ces choix sont conservés sur cet appareil et utilisés en mode réel.</p>
      <Choice
        label="Activité déclarée"
        value={preferences.activity ?? empty}
        options={[empty, ...activities] as const}
        onChange={(v) =>
          save({ ...preferences, activity: v === empty ? null : v })
        }
      />
      <Choice
        label="Besoin déclaré"
        value={preferences.need ?? empty}
        options={[empty, ...needs] as const}
        onChange={(v) => save({ ...preferences, need: v === empty ? null : v })}
      />
      <Choice
        label="Préférence d’accessibilité"
        value={preferences.accessibility ?? empty}
        options={[empty, ...accessibilityOptions] as const}
        onChange={(v) =>
          save({ ...preferences, accessibility: v === empty ? null : v })
        }
      />
    </section>
  )
}

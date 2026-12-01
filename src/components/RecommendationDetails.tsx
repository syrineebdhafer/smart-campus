import { RouteLink } from './RouteDetails'
import { Link } from 'react-router-dom'
import { useCampus } from '../context/contextManager'
import {
  alternativesFor,
  criterionLabels,
  eligibilityLabels,
  type Recommendation,
  type Ranking,
} from '../engines/recommendationEngine'

import { scoreNumber as number, scoreLabel } from '../utils/scoreFormat'
export function ScoreDetails({ item }: { item: Recommendation }) {
  return (
    <details className="score-details">
      <summary>
        Détail du score · {scoreLabel(item.score)}
        {item.partial ? ' · partiel' : ''}
      </summary>
      <dl>
        {item.criteria.map((c) => (
          <div key={c.key} className="reading">
            <dt>
              {criterionLabels[c.key]}
              <small>{c.data}</small>
            </dt>
            <dd>
              {c.value === null
                ? 'Critère exclu'
                : number.format(c.value) + ' / 100'}
              <small>Poids appliqué · {number.format(c.weight)} %</small>
            </dd>
          </div>
        ))}
      </dl>
    </details>
  )
}
export function AlternativeNote({
  item,
  ranking,
}: {
  item: Recommendation
  ranking: Ranking
}) {
  if (
    item.eligibility === 'unrelated' ||
    (!['later', 'unavailable', 'inaccessible'].includes(item.eligibility) &&
      item.level !== 'Élevée')
  )
    return null
  const alternatives = alternativesFor(item, ranking)
  return (
    <p>
      {alternatives.length
        ? 'Autre visite compatible · '
        : 'Aucune alternative compatible confirmée.'}
      {alternatives.map((s, i) => (
        <span key={s.id}>
          {i > 0 ? ' · ' : ''}
          <Link to={'/services/' + s.id}>{s.name}</Link> <RouteLink id={s.id} />
        </span>
      ))}
    </p>
  )
}
export function RecommendationCard({
  item,
  heading,
}: {
  item: Recommendation
  heading: string
}) {
  const ranking = useCampus((s) => s.ranking)
  return (
    <article className="card detail">
      <span className="chip">{heading}</span>
      <h2>
        <Link to={'/services/' + item.id}>{item.name}</Link>
      </h2>
      <p>{item.reason}</p>
      <p>
        {item.hours} · {item.state}
        {item.proximity ? ' · ' + item.proximity : ''}
      </p>
      {item.access && <p>{item.access}</p>}
      <AlternativeNote item={item} ranking={ranking} />
      <ScoreDetails item={item} />
      <RouteLink id={item.id} />
    </article>
  )
}
export function DirectoryScore({ id }: { id: string }) {
  const item = useCampus((s) => s.ranking.items.find((i) => i.id === id)!)
  return (
    <span className="meta">
      {eligibilityLabels[item.eligibility]} · {scoreLabel(item.score)}
      {item.partial ? ' · partiel' : ''}
    </span>
  )
}
export function RankingComparison() {
  const pair = useCampus((s) => s.rankingComparison)
  if (!pair) return null
  const { before, after } = pair
  return (
    <section>
      <h3>Classement avant et après</h3>
      <p>
        Premier choix · {before.best?.name ?? 'Aucun'} →{' '}
        {after.best?.name ?? 'Aucun'}
      </p>
      <p>
        Alternatives ·{' '}
        {before.alternatives.map((s) => s.name).join(', ') || 'Aucune'} →{' '}
        {after.alternatives.map((s) => s.name).join(', ') || 'Aucune'}
      </p>
      <ul>
        {after.items.map((item) => {
          const prior = before.items.find((s) => s.id === item.id)!
          const changed = item.criteria.filter(
            (c, i) => c.data !== prior.criteria[i].data,
          )
          const delta =
            item.score !== null && prior.score !== null
              ? item.score - prior.score
              : null
          return (
            <li key={item.id}>
              <strong>{item.name}</strong> · {scoreLabel(prior.score)} →{' '}
              {scoreLabel(item.score)}
              {delta === null
                ? ''
                : ' (' +
                  (delta > 0 ? '+' : '') +
                  number.format(delta) +
                  ' points)'}
              <p>
                {eligibilityLabels[prior.eligibility]} →{' '}
                {eligibilityLabels[item.eligibility]}.{' '}
                {changed
                  .map((c) => criterionLabels[c.key] + ' · ' + c.data)
                  .join(' / ')}{' '}
                {item.reason}
                {item.access ? ' ' + item.access : ''}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

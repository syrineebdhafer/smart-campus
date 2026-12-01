export const scoreNumber = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 1,
})
export function scoreLabel(score: number | null) {
  return score === null
    ? 'Score indéterminé'
    : scoreNumber.format(score) + ' / 100'
}

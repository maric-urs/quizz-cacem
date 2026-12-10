/** Points dégressifs : 1 000 (le plus rapide) → 250 (dernier correct). */
export const MAX_POINTS_PER_QUESTION = 1000
export const MIN_POINTS_CORRECT = 250

export function pointsForSpeedRank(rank: number, totalCorrect: number): number {
  if (totalCorrect <= 0 || rank < 1) return 0
  if (totalCorrect === 1) return MAX_POINTS_PER_QUESTION
  const t = (rank - 1) / (totalCorrect - 1)
  return Math.max(
    MIN_POINTS_CORRECT,
    Math.round(MAX_POINTS_PER_QUESTION - t * (MAX_POINTS_PER_QUESTION - MIN_POINTS_CORRECT)),
  )
}
import type { Outcome } from './score'

export const START_RATING = 800

/** Elo update after one game. New players move faster (K 40 for the first 10 games, then 24). */
export function updateRating(rating: number, opponent: number, outcome: Outcome, gamesPlayed: number): number {
  const expected = 1 / (1 + 10 ** ((opponent - rating) / 400))
  const actual = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0
  const k = gamesPlayed < 10 ? 40 : 24
  return Math.max(100, Math.round(rating + k * (actual - expected)))
}

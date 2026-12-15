import type { Color } from 'chess.js'
import type { GameAnalysis } from '../analysis/analyzeGame'
import type { Classification } from '../analysis/classification'
import type { GameResult } from '../game/status'

/** Base points for each kind of move. */
export const MOVE_POINTS: Record<Classification, number> = {
  brilliant: 50,
  best: 20,
  excellent: 15,
  good: 10,
  inaccuracy: 0,
  mistake: -10,
  blunder: -25,
}

/** Moves that keep a streak alive. */
const STREAK_MOVES: Classification[] = ['brilliant', 'best', 'excellent', 'good']
/** From the 3rd good move in a row, each good move is worth ×1.5. */
export const STREAK_START = 3
export const STREAK_MULTIPLIER = 1.5

export const RESULT_POINTS = { win: 100, draw: 40, loss: 0 } as const
export const UNDO_PENALTY = 20

export type Outcome = keyof typeof RESULT_POINTS

/** Harder bots pay more: level 1 → ×0.65, level 5 → ×1.25, level 10 → ×2. */
export function levelMultiplier(level: number): number {
  return Math.round((0.5 + level * 0.15) * 100) / 100
}

export function outcomeFor(result: GameResult, you: Color): Outcome {
  if (result === '1/2-1/2') return 'draw'
  return (result === '1-0') === (you === 'w') ? 'win' : 'loss'
}

export interface ScoreBreakdown {
  /** Sum of base points of your moves (can be negative). */
  movePoints: number
  movesCounted: number
  /** Extra points from streaks. */
  streakBonus: number
  bestStreak: number
  multiplier: number
  /** Your move and streak points after the level multiplier (only gains are multiplied). */
  playPoints: number
  outcome: Outcome
  resultPoints: number
  undos: number
  undoPenalty: number
  /** Never below zero. */
  total: number
}

export interface ScoreInput {
  analysis: GameAnalysis
  you: Color
  result: GameResult
  /** Lowest bot level used during the game. */
  level: number
  undos: number
}

/** Points for one game against the bot, with the detail of where they came from. */
export function scoreGame({ analysis, you, result, level, undos }: ScoreInput): ScoreBreakdown {
  let movePoints = 0
  let streakBonus = 0
  let streak = 0
  let bestStreak = 0
  const mine = analysis.moves.filter((m) => m.color === you)

  for (const m of mine) {
    const base = MOVE_POINTS[m.classification]
    movePoints += base
    if (STREAK_MOVES.includes(m.classification)) {
      streak++
      bestStreak = Math.max(bestStreak, streak)
      if (streak >= STREAK_START) streakBonus += Math.round(base * (STREAK_MULTIPLIER - 1))
    } else {
      streak = 0
    }
  }

  const multiplier = levelMultiplier(level)
  const raw = movePoints + streakBonus
  const playPoints = raw > 0 ? Math.round(raw * multiplier) : raw
  const outcome = outcomeFor(result, you)
  const resultPoints = Math.round(RESULT_POINTS[outcome] * multiplier)
  const undoPenalty = undos * UNDO_PENALTY

  return {
    movePoints,
    movesCounted: mine.length,
    streakBonus,
    bestStreak,
    multiplier,
    playPoints,
    outcome,
    resultPoints,
    undos,
    undoPenalty,
    total: Math.max(0, playPoints + resultPoints - undoPenalty),
  }
}

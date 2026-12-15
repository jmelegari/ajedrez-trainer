import type { Color, Move } from 'chess.js'
import type { GameAnalysis } from '../analysis/analyzeGame'
import type { Classification } from '../analysis/classification'
import type { GameOverReason, GameResult } from '../game/status'
import type { Outcome, ScoreBreakdown } from '../scoring/score'

export type Phase = 'opening' | 'middlegame' | 'endgame'
export type ErrorKind = 'inaccuracy' | 'mistake' | 'blunder'

export const PHASES: Phase[] = ['opening', 'middlegame', 'endgame']
export const PHASE_NAMES: Record<Phase, string> = { opening: 'Apertura', middlegame: 'Medio juego', endgame: 'Final' }

/** One finished game against the bot, as saved in the history. */
export interface GameRecord {
  id: string
  endedAt: number
  humanColor: Color
  /** Lowest bot level used in the game. */
  level: number
  botElo: number
  result: GameResult
  outcome: Outcome
  reason?: GameOverReason
  /** Moves in SAN, enough to replay the game. */
  sans: string[]
  undos: number
  ratingBefore: number
  ratingAfter: number
  /** Filled in once the analysis has run. */
  analysis?: {
    accuracy: number
    points: number
    bestStreak: number
    counts: Record<Classification, number>
    /** Your inaccuracies, mistakes and blunders in each phase of the game. */
    phaseErrors: Record<Phase, Record<ErrorKind, number>>
    /** How many of your moves fell in each phase. */
    phaseMoves: Record<Phase, number>
  }
}

const MINOR_MAJOR = { n: 3, b: 3, r: 5, q: 9 } as const

/**
 * Phase of the game when a move was played: the first 10 moves are the opening; once the
 * pieces (not counting pawns and kings) add up to 26 or less between both sides, it's an endgame.
 */
export function phaseOf(move: Move, ply: number): Phase {
  const board = move.before.split(' ')[0]
  let material = 0
  for (const ch of board.toLowerCase()) material += MINOR_MAJOR[ch as keyof typeof MINOR_MAJOR] ?? 0
  if (material <= 26) return 'endgame'
  return ply <= 20 ? 'opening' : 'middlegame'
}

/** Summary of your play in an analysed game, for the history. */
export function summarizeAnalysis(
  moves: Move[],
  analysis: GameAnalysis,
  you: Color,
  score: ScoreBreakdown,
): NonNullable<GameRecord['analysis']> {
  const zero = () => ({ inaccuracy: 0, mistake: 0, blunder: 0 })
  const phaseErrors = { opening: zero(), middlegame: zero(), endgame: zero() }
  const phaseMoves = { opening: 0, middlegame: 0, endgame: 0 }

  analysis.moves.forEach((a, i) => {
    if (a.color !== you) return
    const phase = phaseOf(moves[i], a.ply)
    phaseMoves[phase]++
    if (a.classification === 'inaccuracy' || a.classification === 'mistake' || a.classification === 'blunder') {
      phaseErrors[phase][a.classification]++
    }
  })

  return {
    accuracy: Math.round(analysis.accuracy[you] * 10) / 10,
    points: score.total,
    bestStreak: score.bestStreak,
    counts: analysis.counts[you],
    phaseErrors,
    phaseMoves,
  }
}

/** "1.e4 e5 2.Nf3 Nc6": the first moves, used to group games by opening. */
export function openingKey(sans: string[], plies = 4): string {
  return sans
    .slice(0, plies)
    .map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}.${san}` : san))
    .join(' ')
}

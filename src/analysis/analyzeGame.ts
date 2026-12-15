import { Chess, DEFAULT_POSITION, type Color, type Move, type PieceSymbol } from 'chess.js'
import { lineScore, type StockfishEngine } from '../engine/stockfish'
import { CLASSIFICATION_ORDER, type Classification } from './classification'

/** Engine verdict on one position, always from White's point of view. */
export interface PositionEval {
  /** Centipawns for White; mates are mapped to ±100 000 (see lineScore). */
  cp: number
  /** Mate in N for White (negative: Black mates). */
  mate?: number
  /** The game is over in this position. */
  terminal?: 'checkmate' | 'draw'
  /** Engine's best move here, in UCI notation. */
  bestMove: string | null
}

export interface MoveAnalysis {
  ply: number
  color: Color
  san: string
  classification: Classification
  /** Mover's winning chances (0–100) before and after the move. */
  winBefore: number
  winAfter: number
  /** 0–100, how close the move was to the engine's choice. */
  accuracy: number
  /** What the engine preferred in that position (SAN), null if the move was it. */
  bestSan: string | null
}

export interface GameAnalysis {
  /** One per position: index 0 is the start, index k is after move k. */
  positions: PositionEval[]
  /** moves[k - 1] describes move k. */
  moves: MoveAnalysis[]
  accuracy: Record<Color, number>
  counts: Record<Color, Record<Classification, number>>
}

export interface AnalyzeOptions {
  depth?: number
  onProgress?: (done: number, total: number) => void
  isCancelled?: () => boolean
}

export class AnalysisCancelled extends Error {}

export const DEFAULT_DEPTH = 16

/** Evaluates every position of the game and grades each move. */
export async function analyzeGame(
  moves: Move[],
  engine: StockfishEngine,
  { depth = DEFAULT_DEPTH, onProgress, isCancelled }: AnalyzeOptions = {},
): Promise<GameAnalysis> {
  const fens = [DEFAULT_POSITION, ...moves.map((m) => m.after)]
  const positions: PositionEval[] = []
  engine.newGame()
  for (let i = 0; i < fens.length; i++) {
    if (isCancelled?.()) throw new AnalysisCancelled()
    positions.push(await evaluatePosition(engine, fens[i], depth))
    onProgress?.(i + 1, fens.length)
  }
  return gradeGame(moves, positions)
}

async function evaluatePosition(engine: StockfishEngine, fen: string, depth: number): Promise<PositionEval> {
  const game = new Chess(fen)
  if (game.isCheckmate()) {
    // The side to move is mated.
    return { cp: game.turn() === 'w' ? -100_000 : 100_000, terminal: 'checkmate', bestMove: null }
  }
  if (game.isStalemate() || game.isInsufficientMaterial()) return { cp: 0, terminal: 'draw', bestMove: null }

  const { bestMove, lines } = await engine.search({ fen, depth })
  const line = lines[0]
  const sign = game.turn() === 'w' ? 1 : -1
  if (!line) return { cp: 0, bestMove }
  return {
    cp: sign * lineScore(line),
    ...(line.mate !== undefined && { mate: sign * line.mate }),
    bestMove,
  }
}

/** Grades each move from the evaluations before and after it. Pure: easy to test. */
export function gradeGame(moves: Move[], positions: PositionEval[]): GameAnalysis {
  const analyses = moves.map((move, i) => gradeMove(move, i + 1, positions[i], positions[i + 1]))

  const emptyCounts = () =>
    Object.fromEntries(CLASSIFICATION_ORDER.map((c) => [c, 0])) as Record<Classification, number>
  const counts = { w: emptyCounts(), b: emptyCounts() }
  for (const a of analyses) counts[a.color][a.classification]++

  return {
    positions,
    moves: analyses,
    accuracy: {
      w: gameAccuracy(analyses.filter((a) => a.color === 'w')),
      b: gameAccuracy(analyses.filter((a) => a.color === 'b')),
    },
    counts,
  }
}

function gradeMove(move: Move, ply: number, before: PositionEval, after: PositionEval): MoveAnalysis {
  const sign = move.color === 'w' ? 1 : -1
  const winBefore = winPercent(sign * before.cp)
  const winAfter = winPercent(sign * after.cp)
  const drop = Math.max(0, winBefore - winAfter)
  const isBest = before.bestMove === move.lan

  let classification: Classification
  if ((isBest || drop < 2) && winAfter > 40 && winBefore < 95 && isSacrifice(move)) classification = 'brilliant'
  else if (isBest) classification = 'best'
  else if (drop < 2) classification = 'excellent'
  else if (drop < 5) classification = 'good'
  else if (drop < 10) classification = 'inaccuracy'
  else if (drop < 15) classification = 'mistake'
  else classification = 'blunder'

  return {
    ply,
    color: move.color,
    san: move.san,
    classification,
    winBefore,
    winAfter,
    accuracy: moveAccuracy(drop),
    bestSan: isBest || !before.bestMove ? null : uciToSan(move.before, before.bestMove),
  }
}

/** Winning chances (0–100) for a centipawn score; the curve Lichess fitted on real games. */
export function winPercent(cp: number): number {
  const clamped = Math.max(-10_000, Math.min(10_000, cp))
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1)
}

/** Lichess' move accuracy: 100 for no loss, falling fast as winning chances drop. */
function moveAccuracy(drop: number): number {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669))
}

/** Blend of arithmetic and harmonic mean, so a single blunder weighs more than in a plain average. */
function gameAccuracy(moves: MoveAnalysis[]): number {
  if (moves.length === 0) return 100
  const values = moves.map((m) => Math.max(1, m.accuracy))
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const harmonic = values.length / values.reduce((a, b) => a + 1 / b, 0)
  return (mean + harmonic) / 2
}

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }

/**
 * The moved piece can be taken at a loss for the mover: it lands where a cheaper piece attacks
 * it, or where it is attacked and undefended, and it did not capture something worth as much.
 */
function isSacrifice(move: Move): boolean {
  if (move.piece === 'p' || move.piece === 'k') return false
  const moved = VALUE[move.promotion ?? move.piece]
  const gained = move.captured ? VALUE[move.captured] : 0
  if (moved - gained < 2) return false

  const after = new Chess(move.after)
  const takers = after.moves({ verbose: true }).filter((m) => m.to === move.to)
  if (takers.length === 0) return false
  const cheapest = Math.min(...takers.map((m) => VALUE[m.piece]))
  const defended = after.isAttacked(move.to, move.color)
  return cheapest < moved || !defended
}

function uciToSan(fen: string, uci: string): string | null {
  try {
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san
  } catch {
    return null
  }
}

/** "+1.3", "−0.4", "M3", "−M2", "1-0"… for a White-POV evaluation. */
export function formatEval(e: PositionEval): string {
  if (e.terminal === 'checkmate') return e.cp > 0 ? '1-0' : '0-1'
  if (e.terminal === 'draw') return '½-½'
  if (e.mate !== undefined) return `${e.mate < 0 ? '−' : ''}M${Math.abs(e.mate)}`
  const pawns = e.cp / 100
  return `${pawns > 0 ? '+' : pawns < 0 ? '−' : ''}${Math.abs(pawns).toFixed(1)}`
}

import { Chess } from 'chess.js'
import { lineScore, type StockfishEngine } from './stockfish'

/**
 * How the bot picks a move at a given level:
 * - 'sample': looks at several candidate moves at low depth and picks one at random, favouring
 *   better ones (temperature in centipawns: higher = sloppier), sometimes a random legal move.
 * - 'skill': Stockfish's own Skill Level with a short think.
 * - 'elo': Stockfish limiting itself to an Elo rating.
 * - 'full': Stockfish at full strength.
 */
type Strategy =
  | { kind: 'sample'; depth: number; candidates: number; temperature: number; randomRate: number }
  | { kind: 'skill'; skillLevel: number; movetime: number }
  | { kind: 'elo'; elo: number; movetime: number }
  | { kind: 'full'; movetime: number }

export interface DifficultyLevel {
  level: number
  name: string
  /** Rough playing strength, for display only. */
  elo: number
  strategy: Strategy
}

export const LEVELS: DifficultyLevel[] = [
  { level: 1, name: 'Principiante', elo: 400, strategy: { kind: 'sample', depth: 4, candidates: 10, temperature: 300, randomRate: 0.3 } },
  { level: 2, name: 'Novato', elo: 600, strategy: { kind: 'sample', depth: 5, candidates: 8, temperature: 180, randomRate: 0.15 } },
  { level: 3, name: 'Aprendiz', elo: 800, strategy: { kind: 'sample', depth: 6, candidates: 6, temperature: 100, randomRate: 0.06 } },
  { level: 4, name: 'Aficionado', elo: 1000, strategy: { kind: 'skill', skillLevel: 3, movetime: 150 } },
  { level: 5, name: 'Club', elo: 1200, strategy: { kind: 'skill', skillLevel: 6, movetime: 200 } },
  { level: 6, name: 'Intermedio', elo: 1400, strategy: { kind: 'elo', elo: 1400, movetime: 300 } },
  { level: 7, name: 'Avanzado', elo: 1700, strategy: { kind: 'elo', elo: 1700, movetime: 400 } },
  { level: 8, name: 'Experto', elo: 2000, strategy: { kind: 'elo', elo: 2000, movetime: 500 } },
  { level: 9, name: 'Maestro', elo: 2400, strategy: { kind: 'elo', elo: 2400, movetime: 700 } },
  { level: 10, name: 'Máximo', elo: 2800, strategy: { kind: 'full', movetime: 1000 } },
]

export const MIN_LEVEL = 1
export const MAX_LEVEL = LEVELS.length

export function getLevel(level: number): DifficultyLevel {
  return LEVELS[Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, Math.round(level))) - 1]
}

/** Picks the bot's move (UCI notation) for the position at the given level. */
export async function chooseBotMove(
  engine: StockfishEngine,
  fen: string,
  level: number,
  random: () => number = Math.random,
): Promise<string | null> {
  const s = getLevel(level).strategy

  switch (s.kind) {
    case 'sample': {
      if (random() < s.randomRate) return randomLegalMove(fen, random)
      const { bestMove, lines } = await engine.search({ fen, depth: s.depth, multiPv: s.candidates })
      return sampleLine(lines, s.temperature, random) ?? bestMove
    }
    case 'skill':
      return (await engine.search({ fen, movetime: s.movetime, skillLevel: s.skillLevel })).bestMove
    case 'elo':
      return (await engine.search({ fen, movetime: s.movetime, elo: s.elo })).bestMove
    case 'full':
      return (await engine.search({ fen, movetime: s.movetime })).bestMove
  }
}

/** Softmax over candidate lines: the best move is likeliest, worse ones still get picked sometimes. */
function sampleLine(
  lines: { pv: string[]; mate?: number; scoreCp?: number; multipv: number; depth: number }[],
  temperature: number,
  random: () => number,
): string | null {
  const candidates = lines.filter((l) => l.pv.length > 0)
  if (candidates.length === 0) return null
  const scores = candidates.map(lineScore)
  const best = Math.max(...scores)
  const weights = scores.map((s) => Math.exp(Math.max(-50, (s - best) / temperature)))
  const total = weights.reduce((a, b) => a + b, 0)
  let r = random() * total
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i]
    if (r <= 0) return candidates[i].pv[0]
  }
  return candidates[0].pv[0]
}

function randomLegalMove(fen: string, random: () => number): string | null {
  const moves = new Chess(fen).moves({ verbose: true })
  if (moves.length === 0) return null
  return moves[Math.floor(random() * moves.length)].lan
}

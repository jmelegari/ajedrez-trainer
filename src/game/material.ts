import type { Color, PieceSymbol } from 'chess.js'

const VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const START_COUNT: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 }
const ORDER: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p']

export interface MaterialSide {
  /** Opponent pieces this side has captured, most valuable first. */
  captured: PieceSymbol[]
  /** Material lead over the opponent (0 if behind or level). */
  advantage: number
}

/** Captured pieces and material balance for both sides, read from a FEN. */
export function getMaterial(fen: string): Record<Color, MaterialSide> {
  const counts: Record<Color, Record<PieceSymbol, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  }
  for (const ch of fen.split(' ')[0]) {
    const lower = ch.toLowerCase() as PieceSymbol
    if (lower in VALUES) counts[ch === lower ? 'b' : 'w'][lower]++
  }

  const score = (c: Color) => ORDER.reduce((sum, p) => sum + counts[c][p] * VALUES[p], 0)
  const capturedBy = (c: Color): PieceSymbol[] => {
    const opp: Color = c === 'w' ? 'b' : 'w'
    // Promotions can push a count above the start; clamp so nothing negative is shown.
    return ORDER.flatMap((p) => Array(Math.max(0, START_COUNT[p] - counts[opp][p])).fill(p))
  }

  const diff = score('w') - score('b')
  return {
    w: { captured: capturedBy('w'), advantage: Math.max(0, diff) },
    b: { captured: capturedBy('b'), advantage: Math.max(0, -diff) },
  }
}

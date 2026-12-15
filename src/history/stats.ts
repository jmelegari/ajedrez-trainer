import { openingKey, PHASES, type ErrorKind, type GameRecord, type Phase } from './record'

export const OUTCOME_SHORT = { win: 'Ganaste', draw: 'Tablas', loss: 'Perdiste' } as const

export interface PhaseStat {
  phase: Phase
  moves: number
  errors: Record<ErrorKind, number>
  /** Inaccuracies + mistakes + blunders per 10 of your moves in this phase. */
  per10: number
}

export interface OpeningStat {
  key: string
  games: number
  wins: number
  draws: number
  losses: number
  /** Average accuracy over the analysed games, null if none. */
  accuracy: number | null
}

const analysed = (games: GameRecord[]) => games.filter((g) => g.analysis)

export function averageAccuracy(games: GameRecord[], lastN = 10): number | null {
  const recent = analysed(games).slice(-lastN)
  if (recent.length === 0) return null
  return recent.reduce((s, g) => s + g.analysis!.accuracy, 0) / recent.length
}

export function phaseStats(games: GameRecord[]): PhaseStat[] {
  return PHASES.map((phase) => {
    const errors = { inaccuracy: 0, mistake: 0, blunder: 0 }
    let moves = 0
    for (const g of analysed(games)) {
      moves += g.analysis!.phaseMoves[phase]
      const e = g.analysis!.phaseErrors[phase]
      errors.inaccuracy += e.inaccuracy
      errors.mistake += e.mistake
      errors.blunder += e.blunder
    }
    const total = errors.inaccuracy + errors.mistake + errors.blunder
    return { phase, moves, errors, per10: moves ? (total / moves) * 10 : 0 }
  })
}

/** Your most played starts (first two moves each), most played first. */
export function openingStats(games: GameRecord[], limit = 5): OpeningStat[] {
  const map = new Map<string, GameRecord[]>()
  for (const g of games) {
    if (g.sans.length < 4) continue
    const key = openingKey(g.sans)
    map.set(key, [...(map.get(key) ?? []), g])
  }
  return [...map.entries()]
    .map(([key, list]) => {
      const withAcc = analysed(list)
      return {
        key,
        games: list.length,
        wins: list.filter((g) => g.outcome === 'win').length,
        draws: list.filter((g) => g.outcome === 'draw').length,
        losses: list.filter((g) => g.outcome === 'loss').length,
        accuracy: withAcc.length ? withAcc.reduce((s, g) => s + g.analysis!.accuracy, 0) / withAcc.length : null,
      }
    })
    .sort((a, b) => b.games - a.games)
    .slice(0, limit)
}

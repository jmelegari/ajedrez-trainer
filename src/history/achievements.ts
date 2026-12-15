import type { GameRecord } from './record'

export interface Achievement {
  id: string
  icon: string
  name: string
  description: string
  /** Unlocked by this list of games (oldest first)? */
  test: (games: GameRecord[]) => boolean
}

const wins = (games: GameRecord[]) => games.filter((g) => g.outcome === 'win')
/** Long enough that a single lucky game doesn't count. */
const MIN_MOVES = 10
const analysed = (games: GameRecord[]) =>
  games.filter((g) => g.analysis && g.sans.length >= MIN_MOVES * 2 - 1)

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-game',
    icon: '♟️',
    name: 'Primera partida',
    description: 'Jugá tu primera partida contra el bot.',
    test: (g) => g.length >= 1,
  },
  { id: 'first-win', icon: '🏁', name: 'Primera victoria', description: 'Ganale al bot.', test: (g) => wins(g).length >= 1 },
  {
    id: 'checkmate',
    icon: '👑',
    name: 'Jaque mate',
    description: 'Ganá una partida dando mate.',
    test: (g) => wins(g).some((x) => x.reason === 'checkmate'),
  },
  {
    id: 'clean',
    icon: '🧼',
    name: 'Partida limpia',
    description: `Una partida de ${MIN_MOVES}+ jugadas sin errores graves.`,
    test: (g) => analysed(g).some((x) => x.analysis!.counts.blunder === 0),
  },
  {
    id: 'sharp',
    icon: '🎯',
    name: 'Francotirador',
    description: `Precisión de 90% o más en una partida de ${MIN_MOVES}+ jugadas.`,
    test: (g) => analysed(g).some((x) => x.analysis!.accuracy >= 90),
  },
  {
    id: 'brilliant',
    icon: '💎',
    name: 'Brillante',
    description: 'Hacé una jugada brillante.',
    test: (g) => g.some((x) => (x.analysis?.counts.brilliant ?? 0) > 0),
  },
  {
    id: 'streak',
    icon: '🔥',
    name: 'En racha',
    description: '8 jugadas buenas seguidas en una partida.',
    test: (g) => g.some((x) => (x.analysis?.bestStreak ?? 0) >= 8),
  },
  {
    id: 'no-undo',
    icon: '🧠',
    name: 'Sin ayuda',
    description: 'Ganá sin usar "Deshacer".',
    test: (g) => wins(g).some((x) => x.undos === 0),
  },
  {
    id: 'beat-5',
    icon: '🥉',
    name: 'Jugador de club',
    description: 'Ganale al bot en nivel 5 o más.',
    test: (g) => wins(g).some((x) => x.level >= 5),
  },
  {
    id: 'beat-8',
    icon: '🥇',
    name: 'Cazador de expertos',
    description: 'Ganale al bot en nivel 8 o más.',
    test: (g) => wins(g).some((x) => x.level >= 8),
  },
  {
    id: 'elo-1000',
    icon: '📈',
    name: 'Cuatro cifras',
    description: 'Llegá a 1000 de ELO.',
    test: (g) => g.some((x) => x.ratingAfter >= 1000),
  },
  {
    id: 'elo-1200',
    icon: '🚀',
    name: 'Despegue',
    description: 'Llegá a 1200 de ELO.',
    test: (g) => g.some((x) => x.ratingAfter >= 1200),
  },
  {
    id: 'ten-games',
    icon: '📅',
    name: 'Constancia',
    description: 'Jugá 10 partidas.',
    test: (g) => g.length >= 10,
  },
  {
    id: 'thousand-points',
    icon: '💰',
    name: 'Mil puntos',
    description: 'Acumulá 1000 puntos.',
    test: (g) => g.reduce((sum, x) => sum + (x.analysis?.points ?? 0), 0) >= 1000,
  },
]

/** Achievements unlocked by these games, with the game that unlocked each one. */
export function unlockedAchievements(games: GameRecord[]): Map<string, GameRecord> {
  const unlocked = new Map<string, GameRecord>()
  for (let i = 0; i < games.length; i++) {
    const upTo = games.slice(0, i + 1)
    for (const a of ACHIEVEMENTS) {
      if (!unlocked.has(a.id) && a.test(upTo)) unlocked.set(a.id, games[i])
    }
  }
  return unlocked
}

/** Achievements this game unlocked (none it had already). */
export function newAchievementsFor(games: GameRecord[], gameId: string): Achievement[] {
  return ACHIEVEMENTS.filter((a) => unlockedAchievements(games).get(a.id)?.id === gameId)
}

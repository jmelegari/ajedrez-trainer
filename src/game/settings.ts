import type { Color } from 'chess.js'

export type GameMode = 'bot' | 'local'
export type ColorChoice = Color | 'random'

/** What the new-game dialog remembers between visits. */
export interface GameSettings {
  mode: GameMode
  colorChoice: ColorChoice
  level: number
}

/** The game being played: the color is resolved (no more 'random'). */
export interface ActiveGame {
  /** Unique per game, so its result and points are counted once. */
  id: string
  /** 'review': a saved game opened from the history, to look at, not to play. */
  mode: GameMode | 'review'
  humanColor: Color
  level: number
  /** Lowest level used during the game: what the score and rating go by. */
  minLevel: number
  /** Moves taken back with "Deshacer" (each one costs points). */
  undos: number
}

const STORAGE_KEY = 'ajedrez-trainer:settings'
const DEFAULTS: GameSettings = { mode: 'bot', colorChoice: 'w', level: 3 }

export function loadSettings(): GameSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return { ...DEFAULTS, ...saved }
  } catch {
    return DEFAULTS
  }
}

export function saveSettings(settings: GameSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

export function resolveColor(choice: ColorChoice): Color {
  if (choice !== 'random') return choice
  return Math.random() < 0.5 ? 'w' : 'b'
}

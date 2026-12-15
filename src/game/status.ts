import type { Chess, Color } from 'chess.js'

export type GameResult = '1-0' | '0-1' | '1/2-1/2' | '*'

export type GameOverReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient'
  | 'threefold'
  | 'fifty-moves'
  | 'resign'

export interface GameStatus {
  isOver: boolean
  result: GameResult
  reason?: GameOverReason
  /** Side to move in the live position. */
  turn: Color
  inCheck: boolean
}

/** A game ended by the players rather than by the rules (e.g. resignation). */
export interface ManualEnding {
  result: GameResult
  reason: GameOverReason
}

export function getGameStatus(game: Chess, manualEnding: ManualEnding | null): GameStatus {
  const turn = game.turn()
  const inCheck = game.inCheck()
  const base = { turn, inCheck }

  if (manualEnding) return { ...base, isOver: true, ...manualEnding }

  if (game.isCheckmate()) {
    return { ...base, isOver: true, result: turn === 'w' ? '0-1' : '1-0', reason: 'checkmate' }
  }
  if (game.isStalemate()) return { ...base, isOver: true, result: '1/2-1/2', reason: 'stalemate' }
  if (game.isInsufficientMaterial()) {
    return { ...base, isOver: true, result: '1/2-1/2', reason: 'insufficient' }
  }
  if (game.isThreefoldRepetition()) {
    return { ...base, isOver: true, result: '1/2-1/2', reason: 'threefold' }
  }
  if (game.isDrawByFiftyMoves()) {
    return { ...base, isOver: true, result: '1/2-1/2', reason: 'fifty-moves' }
  }
  return { ...base, isOver: false, result: '*' }
}

export const colorName = (c: Color) => (c === 'w' ? 'Blancas' : 'Negras')

const REASON_TEXT: Record<GameOverReason, string> = {
  checkmate: 'Jaque mate',
  stalemate: 'Ahogado',
  insufficient: 'Material insuficiente',
  threefold: 'Triple repetición',
  'fifty-moves': 'Regla de los 50 movimientos',
  resign: 'Abandono',
}

/**
 * Headline and detail line for the status card. With `you` set (playing the bot), it is
 * worded from your side: "Tu turno", "¡Ganaste!"…
 */
export function describeStatus(
  status: GameStatus,
  you?: Color,
): { title: string; detail: string } {
  const reason = status.reason ? REASON_TEXT[status.reason] : ''
  if (you) {
    if (!status.isOver) {
      if (status.turn !== you) return { title: 'El bot está pensando…', detail: `Jugás con ${colorName(you).toLowerCase()}` }
      return { title: 'Tu turno', detail: status.inCheck ? '¡Jaque!' : `Jugás con ${colorName(you).toLowerCase()}` }
    }
    if (status.result === '1/2-1/2') return { title: 'Tablas', detail: reason }
    const youWon = (status.result === '1-0') === (you === 'w')
    return { title: youWon ? '¡Ganaste!' : 'Ganó el bot', detail: reason }
  }

  if (!status.isOver) {
    return {
      title: `Juegan ${colorName(status.turn)}`,
      detail: status.inCheck ? '¡Jaque!' : 'Partida en curso',
    }
  }
  if (status.result === '1/2-1/2') return { title: 'Tablas', detail: reason }
  const winner = status.result === '1-0' ? 'Blancas' : 'Negras'
  return { title: `Ganan las ${winner}`, detail: reason }
}

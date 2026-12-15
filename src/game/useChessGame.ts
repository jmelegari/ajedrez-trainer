import { Chess, DEFAULT_POSITION, type Color, type Move } from 'chess.js'
import { useCallback, useMemo, useState } from 'react'
import { getGameStatus, type ManualEnding } from './status'

export interface MoveInput {
  from: string
  to: string
  promotion?: string
}

/** Rebuilds a game from its move list, so threefold repetition and the 50-move rule are tracked. */
function replay(moves: Move[]): Chess {
  const game = new Chess()
  for (const m of moves) game.move(m.san)
  return game
}

/**
 * Game state: the moves played, which ply is on screen (to step back through the game),
 * and how the game ended. The live position is always the last move.
 */
export function useChessGame() {
  const [moves, setMoves] = useState<Move[]>([])
  /** Ply shown on the board; null means "follow the live position". */
  const [viewPly, setViewPly] = useState<number | null>(null)
  const [manualEnding, setManualEnding] = useState<ManualEnding | null>(null)

  const game = useMemo(() => replay(moves), [moves])
  const status = useMemo(() => getGameStatus(game, manualEnding), [game, manualEnding])

  const shownPly = viewPly ?? moves.length
  const isLive = shownPly === moves.length
  const shownFen = shownPly === 0 ? DEFAULT_POSITION : moves[shownPly - 1].after
  const shownLastMove = shownPly === 0 ? null : moves[shownPly - 1]

  const makeMove = useCallback(
    (input: MoveInput): Move | null => {
      if (status.isOver) return null
      const next = replay(moves)
      try {
        const move = next.move(input)
        setMoves([...moves, move])
        setViewPly(null)
        return move
      } catch {
        return null // illegal move
      }
    },
    [moves, status.isOver],
  )

  const undo = useCallback(
    (plies = 1) => {
      setMoves((prev) => prev.slice(0, Math.max(0, prev.length - plies)))
      setManualEnding(null)
      setViewPly(null)
    },
    [],
  )

  const reset = useCallback(() => {
    setMoves([])
    setManualEnding(null)
    setViewPly(null)
  }, [])

  /** Loads a finished game from its SAN moves (to review it), showing its final position. */
  const load = useCallback((sans: string[], ending: ManualEnding | null) => {
    const game = new Chess()
    for (const san of sans) game.move(san)
    setMoves(game.history({ verbose: true }))
    setManualEnding(ending)
    setViewPly(null)
  }, [])

  const resign = useCallback(
    (color: Color) => {
      if (status.isOver) return
      setManualEnding({ result: color === 'w' ? '0-1' : '1-0', reason: 'resign' })
    },
    [status.isOver],
  )

  const goToPly = useCallback(
    (ply: number) => {
      const clamped = Math.max(0, Math.min(moves.length, ply))
      setViewPly(clamped === moves.length ? null : clamped)
    },
    [moves.length],
  )

  return {
    moves,
    status,
    /** Live position (not the one being browsed). */
    fen: game.fen(),
    pgn: () => game.pgn(),
    shownPly,
    shownFen,
    shownLastMove,
    isLive,
    makeMove,
    undo,
    reset,
    load,
    resign,
    goToPly,
  }
}

export type ChessGame = ReturnType<typeof useChessGame>

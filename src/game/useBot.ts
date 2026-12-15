import type { Color } from 'chess.js'
import { useEffect, useRef } from 'react'
import { chooseBotMove } from '../engine/difficulty'
import { getBotEngine } from '../engine/stockfish'
import type { MoveInput } from './useChessGame'

/**
 * The bot never answers faster than this, so its moves feel human and are easy to follow.
 * A small random extra keeps its rhythm from feeling mechanical.
 */
const MIN_THINK_MS = 1000
const THINK_JITTER_MS = 300

interface UseBotOptions {
  enabled: boolean
  botColor: Color
  level: number
  /** Live position. */
  fen: string
  isOver: boolean
  makeMove: (move: MoveInput) => unknown
}

/** Plays the bot's move whenever it is its turn. Returns whether it is thinking. */
export function useBot({ enabled, botColor, level, fen, isOver, makeMove }: UseBotOptions) {
  const botToMove = enabled && !isOver && fen.split(' ')[1] === botColor

  const makeMoveRef = useRef(makeMove)
  useEffect(() => {
    makeMoveRef.current = makeMove
  })

  useEffect(() => {
    if (!botToMove) return
    let cancelled = false
    const engine = getBotEngine()
    const started = performance.now()
    const minThink = MIN_THINK_MS + Math.random() * THINK_JITTER_MS

    chooseBotMove(engine, fen, level)
      .then(async (uci) => {
        const wait = minThink - (performance.now() - started)
        if (wait > 0) await new Promise((r) => setTimeout(r, wait))
        if (cancelled || !uci) return
        makeMoveRef.current({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      })
      .catch((err) => console.error('El bot no pudo elegir jugada', err))

    // Position, level or game changed: drop this search.
    return () => {
      cancelled = true
      engine.stop()
    }
  }, [botToMove, fen, level])

  return { thinking: botToMove }
}

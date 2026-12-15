import type { Move } from 'chess.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getAnalysisEngine } from '../engine/stockfish'
import { AnalysisCancelled, analyzeGame, type GameAnalysis } from './analyzeGame'

interface AnalysisState {
  /** The move list this analysis belongs to; a new game makes it stale. */
  forMoves: Move[]
  progress: number
  result: GameAnalysis | null
  error?: string
}

/** Runs the analysis of the current game on demand and tracks its progress. */
export function useGameAnalysis(moves: Move[]) {
  const [state, setState] = useState<AnalysisState | null>(null)
  const runRef = useRef<{ cancelled: boolean } | null>(null)

  // Moves changed (new game, undo…): stop any analysis of the old game.
  useEffect(
    () => () => {
      if (runRef.current) runRef.current.cancelled = true
    },
    [moves],
  )

  const start = useCallback(() => {
    if (runRef.current) runRef.current.cancelled = true
    const run = { cancelled: false }
    runRef.current = run
    setState({ forMoves: moves, progress: 0, result: null })

    analyzeGame(moves, getAnalysisEngine(), {
      isCancelled: () => run.cancelled,
      onProgress: (done, total) => {
        if (!run.cancelled) setState((s) => s && { ...s, progress: done / total })
      },
    })
      .then((result) => {
        if (!run.cancelled) setState({ forMoves: moves, progress: 1, result })
      })
      .catch((err) => {
        if (err instanceof AnalysisCancelled || run.cancelled) return
        console.error(err)
        setState({ forMoves: moves, progress: 0, result: null, error: 'No se pudo analizar la partida.' })
      })
  }, [moves])

  const current = state?.forMoves === moves ? state : null
  return {
    start,
    running: current !== null && current.result === null && !current.error,
    progress: current?.progress ?? 0,
    result: current?.result ?? null,
    error: current?.error,
  }
}

import type { Move } from 'chess.js'
import { useEffect, useRef } from 'react'
import { CLASSIFICATIONS, type Classification } from '../analysis/classification'

interface MoveListProps {
  moves: Move[]
  /** Ply currently on the board (0 = start position). */
  shownPly: number
  onSelectPly: (ply: number) => void
  /** After analysis: grade of each move, classifications[k - 1] for move k. */
  classifications?: Classification[]
}

/** Numbered move list; click a move to see that position. */
export function MoveList({ moves, shownPly, onSelectPly, classifications }: MoveListProps) {
  const activeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' })
  }, [shownPly, moves.length])

  if (moves.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-sm text-stone-500">
        Las jugadas van a aparecer acá.
      </p>
    )
  }

  const rows = []
  for (let i = 0; i < moves.length; i += 2) rows.push(i)

  const cell = (ply: number) => {
    const move = moves[ply - 1]
    if (!move) return <span />
    const active = ply === shownPly
    const cls = classifications?.[ply - 1]
    const info = cls ? CLASSIFICATIONS[cls] : null
    return (
      <button
        ref={active ? activeRef : undefined}
        type="button"
        title={info?.label}
        onClick={() => onSelectPly(ply)}
        className={`flex items-center justify-between rounded px-2 py-0.5 text-left font-mono text-sm transition ${
          active ? 'bg-amber-200/90 font-semibold text-stone-900' : 'text-stone-200 hover:bg-white/10'
        }`}
      >
        {move.san}
        {info && (
          <span className={`ml-1 text-xs font-bold ${active ? 'text-stone-700' : info.text}`}>{info.symbol}</span>
        )}
      </button>
    )
  }

  return (
    <ol className="grid grid-cols-[2.5rem_1fr_1fr] gap-y-0.5 px-2 py-2">
      {rows.map((i) => (
        <li key={i} className="contents">
          <span className="py-0.5 pr-2 text-right font-mono text-sm text-stone-500">{i / 2 + 1}.</span>
          {cell(i + 1)}
          {cell(i + 2)}
        </li>
      ))}
    </ol>
  )
}

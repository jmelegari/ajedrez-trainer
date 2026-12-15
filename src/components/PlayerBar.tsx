import type { Color } from 'chess.js'
import { defaultPieces } from 'react-chessboard'
import type { MaterialSide } from '../game/material'

interface PlayerBarProps {
  color: Color
  name: string
  material: MaterialSide
  isToMove: boolean
  /** Shows "pensando…" next to the name (the bot's turn). */
  thinking?: boolean
}

/** Player name, the pieces they captured and their material lead. */
export function PlayerBar({ color, name, material, isToMove, thinking }: PlayerBarProps) {
  const opponent: Color = color === 'w' ? 'b' : 'w'
  return (
    <div className="flex h-10 items-center gap-3 px-1">
      <span
        className={`size-3 rounded-full ring-1 ring-white/30 ${color === 'w' ? 'bg-stone-100' : 'bg-stone-900'}`}
      />
      <span className={`font-semibold ${isToMove ? 'text-amber-200' : 'text-stone-300'}`}>{name}</span>
      {thinking && <span className="animate-pulse text-sm text-stone-400">pensando…</span>}
      {material.captured.length > 0 && (
        // Light chip so captured black pieces stay visible on the dark background.
        <div className="flex items-center rounded-md bg-stone-300/90 py-0.5 pr-2 pl-1">
          {material.captured.map((p, i) => (
            <span key={i} className="-mr-1.5 size-5">
              {defaultPieces[`${opponent}${p.toUpperCase()}`]?.()}
            </span>
          ))}
        </div>
      )}
      {material.advantage > 0 && (
        <span className="text-sm font-medium text-stone-400">+{material.advantage}</span>
      )}
    </div>
  )
}

import type { Color } from 'chess.js'
import { defaultPieces } from 'react-chessboard'

const CHOICES = [
  { piece: 'q', label: 'Dama' },
  { piece: 'r', label: 'Torre' },
  { piece: 'b', label: 'Alfil' },
  { piece: 'n', label: 'Caballo' },
] as const

interface PromotionPickerProps {
  color: Color
  onPick: (piece: 'q' | 'r' | 'b' | 'n') => void
  onCancel: () => void
}

/** Overlay over the board asking which piece the pawn becomes. */
export function PromotionPicker({ color, onPick, onCancel }: PromotionPickerProps) {
  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center rounded-md bg-black/55 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="rounded-xl bg-stone-900 p-4 shadow-2xl ring-1 ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mb-3 text-center text-sm font-medium text-stone-300">Coronar como…</p>
        <div className="flex gap-2">
          {CHOICES.map(({ piece, label }) => {
            const render = defaultPieces[`${color}${piece.toUpperCase()}`]
            return (
              <button
                key={piece}
                type="button"
                title={label}
                onClick={() => onPick(piece)}
                className="flex size-16 items-center justify-center rounded-lg bg-stone-800 p-1.5 transition hover:bg-amber-200/90 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                {render?.()}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

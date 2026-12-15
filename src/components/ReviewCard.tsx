import type { GameRecord } from '../history/record'
import { formatDate } from './format'

interface ReviewCardProps {
  record: GameRecord | undefined
  onBack: () => void
}

/** Shown while going through a saved game: when it was played and what it was worth. */
export function ReviewCard({ record, onBack }: ReviewCardProps) {
  const delta = record ? record.ratingAfter - record.ratingBefore : 0
  return (
    <div className="rounded-xl bg-stone-900 p-4 ring-1 ring-white/5">
      <p className="text-xs font-semibold tracking-wider text-stone-400 uppercase">Partida guardada</p>
      {record && (
        <p className="mt-1 text-sm text-stone-300">
          {formatDate(record.endedAt)} · Nivel {record.level}
          {record.analysis && <> · {record.analysis.points} pts</>} · ELO {record.ratingAfter} (
          {delta >= 0 ? '+' : ''}
          {delta})
        </p>
      )}
      <button
        type="button"
        onClick={onBack}
        className="mt-3 w-full rounded-lg bg-stone-800 px-3 py-1.5 text-sm text-stone-200 hover:bg-stone-700"
      >
        ← Volver al progreso
      </button>
    </div>
  )
}

import type { Color } from 'chess.js'
import type { ReactNode } from 'react'
import type { GameAnalysis } from '../analysis/analyzeGame'
import { CLASSIFICATIONS, type Classification } from '../analysis/classification'

interface AnalysisTimelineProps {
  analysis: GameAnalysis
  shownPly: number
  onSelectPly: (ply: number) => void
  /** Your color against the bot: "next error" then jumps between your errors only. */
  you?: Color
}

const ERRORS: Classification[] = ['inaccuracy', 'mistake', 'blunder']
/** Moves that get a colored mark on the timeline; the rest stay neutral. */
const MARKED: Classification[] = ['brilliant', ...ERRORS]

/** Step through the analysed game move by move: big arrows, a clickable timeline, jump to errors. */
export function AnalysisTimeline({ analysis, shownPly, onSelectPly, you }: AnalysisTimelineProps) {
  const total = analysis.moves.length
  const move = shownPly > 0 ? analysis.moves[shownPly - 1] : null
  const info = move ? CLASSIFICATIONS[move.classification] : null

  const isError = (ply: number) => {
    const m = analysis.moves[ply - 1]
    return ERRORS.includes(m.classification) && (!you || m.color === you)
  }
  const plies = analysis.moves.map((m) => m.ply)
  const prevError = [...plies].reverse().find((p) => p < shownPly && isError(p))
  const nextError = plies.find((p) => p > shownPly && isError(p))

  return (
    <div className="mt-3 rounded-xl bg-stone-900 p-3 ring-1 ring-white/5">
      <div className="flex items-center gap-1.5">
        <ArrowButton label="Ir al inicio (Inicio)" disabled={shownPly === 0} onClick={() => onSelectPly(0)} small>
          <path d="M6 5v14M18 6l-8 6 8 6V6z" />
        </ArrowButton>
        <ArrowButton label="Jugada anterior (←)" disabled={shownPly === 0} onClick={() => onSelectPly(shownPly - 1)}>
          <path d="M15 5l-7 7 7 7" />
        </ArrowButton>

        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="text-xs text-stone-400">
            Jugada {shownPly} de {total}
          </p>
          {move && info ? (
            <p className="leading-tight font-semibold text-stone-100 sm:truncate">
              <span className="font-mono text-stone-400">
                {Math.ceil(move.ply / 2)}
                {move.color === 'w' ? '.' : '...'}
              </span>{' '}
              <span className="font-mono">{move.san}</span>{' '}
              <span className={`${info.text} max-sm:block`}>
                {info.symbol} {info.label}
              </span>
            </p>
          ) : (
            <p className="font-semibold text-stone-300">Posición inicial</p>
          )}
        </div>

        <ArrowButton label="Jugada siguiente (→)" disabled={shownPly >= total} onClick={() => onSelectPly(shownPly + 1)}>
          <path d="M9 5l7 7-7 7" />
        </ArrowButton>
        <ArrowButton label="Ir al final (Fin)" disabled={shownPly >= total} onClick={() => onSelectPly(total)} small>
          <path d="M18 5v14M6 6l8 6-8 6V6z" />
        </ArrowButton>
      </div>

      {/* Timeline: one cell per move, errors and brilliant moves in their color. Click to jump. */}
      <div className="mt-3 flex h-5 items-center gap-px" role="group" aria-label="Línea de tiempo de la partida">
        {analysis.moves.map((m) => {
          const current = m.ply === shownPly
          const marked = MARKED.includes(m.classification)
          return (
            <button
              key={m.ply}
              type="button"
              title={`${Math.ceil(m.ply / 2)}${m.color === 'w' ? '.' : '...'} ${m.san} — ${CLASSIFICATIONS[m.classification].label}`}
              aria-label={`Ir a la jugada ${m.ply}: ${m.san}, ${CLASSIFICATIONS[m.classification].label}`}
              aria-current={current ? 'step' : undefined}
              onClick={() => onSelectPly(m.ply)}
              className={`min-w-0 flex-1 rounded-sm transition-[height] ${current ? 'h-5 ring-2 ring-amber-200' : marked ? 'h-3.5' : 'h-2 hover:h-3'}`}
              style={{
                background: marked
                  ? CLASSIFICATIONS[m.classification].color
                  : m.ply <= shownPly
                    ? '#78716c'
                    : '#44403c',
              }}
            />
          )
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={prevError === undefined}
          onClick={() => prevError !== undefined && onSelectPly(prevError)}
          className="rounded-lg bg-stone-800 px-2 py-1.5 text-sm text-stone-200 transition hover:bg-stone-700 disabled:opacity-35"
        >
          ← Error {you && <span className="max-sm:hidden">tuyo </span>}anterior
        </button>
        <button
          type="button"
          disabled={nextError === undefined}
          onClick={() => nextError !== undefined && onSelectPly(nextError)}
          className="rounded-lg bg-stone-800 px-2 py-1.5 text-sm text-stone-200 transition hover:bg-stone-700 disabled:opacity-35"
        >
          Siguiente error {you && <span className="max-sm:hidden">tuyo </span>}→
        </button>
      </div>
    </div>
  )
}

function ArrowButton(props: {
  label: string
  disabled: boolean
  onClick: () => void
  small?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className={`flex shrink-0 items-center justify-center rounded-lg transition disabled:opacity-25 ${
        props.small
          ? 'size-9 text-stone-400 hover:bg-white/10 hover:text-stone-200 sm:size-10'
          : 'h-12 w-12 bg-amber-200 sm:w-14 text-stone-900 hover:bg-amber-100 disabled:bg-stone-700 disabled:text-stone-400'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        className={props.small ? 'size-5' : 'size-7'}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {props.children}
      </svg>
    </button>
  )
}

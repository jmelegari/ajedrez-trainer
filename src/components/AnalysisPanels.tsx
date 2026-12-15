import type { Color } from 'chess.js'
import { formatEval, type GameAnalysis } from '../analysis/analyzeGame'
import { CLASSIFICATION_ORDER, CLASSIFICATIONS } from '../analysis/classification'

/** Progress while the engine goes through the game. */
export function AnalysisProgress({ progress }: { progress: number }) {
  return (
    <div className="rounded-xl bg-stone-900 p-4 ring-1 ring-white/5">
      <p className="mb-2 text-sm font-medium text-stone-200">Analizando la partida… {Math.round(progress * 100)}%</p>
      <div className="h-2 overflow-hidden rounded-full bg-stone-800">
        <div className="h-full rounded-full bg-amber-200 transition-[width]" style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  )
}

interface MoveInsightProps {
  analysis: GameAnalysis
  shownPly: number
  onSelectPly: (ply: number) => void
}

/** What the move on the board was worth, and what the engine preferred. */
export function MoveInsight({ analysis, shownPly, onSelectPly }: MoveInsightProps) {
  const evaluation = formatEval(analysis.positions[shownPly])
  const move = shownPly > 0 ? analysis.moves[shownPly - 1] : null
  const info = move ? CLASSIFICATIONS[move.classification] : null

  return (
    <div className="rounded-xl bg-stone-900 p-4 ring-1 ring-white/5">
      <div className="flex items-baseline justify-between gap-2">
        {move && info ? (
          <p className="font-semibold text-stone-100">
            <span className="mr-1.5 font-mono text-stone-400">
              {Math.ceil(move.ply / 2)}
              {move.color === 'w' ? '.' : '...'}
            </span>
            <span className="font-mono">{move.san}</span>
            <span className={`ml-2 ${info.text}`}>
              {info.symbol} {info.label}
            </span>
          </p>
        ) : (
          <p className="font-semibold text-stone-100">Posición inicial</p>
        )}
        <span className="shrink-0 rounded bg-stone-800 px-2 py-0.5 font-mono text-sm text-stone-200">{evaluation}</span>
      </div>
      {info && <p className="mt-1 text-sm text-stone-400">{info.description}</p>}
      {move?.bestSan && (
        <button
          type="button"
          onClick={() => onSelectPly(move.ply - 1)}
          className="mt-3 w-full rounded-lg bg-emerald-400/10 px-3 py-1.5 text-left text-sm text-emerald-200 ring-1 ring-emerald-400/30 hover:bg-emerald-400/20"
        >
          Lo mejor era <span className="font-mono font-semibold">{move.bestSan}</span> · ver en el tablero →
        </button>
      )}
      <p className="mt-3 text-xs text-stone-500">La flecha verde marca la mejor jugada en la posición del tablero.</p>
    </div>
  )
}

interface AnalysisSummaryProps {
  analysis: GameAnalysis
  names: Record<Color, string>
}

/** Accuracy and how many moves of each kind each side played. */
export function AnalysisSummary({ analysis, names }: AnalysisSummaryProps) {
  const sides: Color[] = ['w', 'b']
  return (
    <div className="mt-4 rounded-xl bg-stone-900 p-4 ring-1 ring-white/5">
      <h2 className="mb-3 text-sm font-semibold tracking-wider text-stone-400 uppercase">Resumen</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-stone-300">
            <th />
            {sides.map((c) => (
              <th key={c} className="w-1/4 pb-2 text-center font-semibold">
                {names[c]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="pb-3 text-stone-400">Precisión</td>
            {sides.map((c) => (
              <td key={c} className="pb-3 text-center text-xl font-bold text-stone-100 sm:text-2xl">
                {analysis.accuracy[c].toFixed(1)}
                <span className="text-sm font-normal text-stone-400">%</span>
              </td>
            ))}
          </tr>
          {CLASSIFICATION_ORDER.map((cls) => {
            const info = CLASSIFICATIONS[cls]
            return (
              <tr key={cls} className="border-t border-white/5">
                <td className="py-1">
                  <span className={`inline-block w-6 font-bold ${info.text}`}>{info.symbol}</span>
                  <span className="text-stone-300">{info.label}</span>
                </td>
                {sides.map((c) => (
                  <td key={c} className={`py-1 text-center font-mono ${analysis.counts[c][cls] ? info.text : 'text-stone-600'}`}>
                    {analysis.counts[c][cls]}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

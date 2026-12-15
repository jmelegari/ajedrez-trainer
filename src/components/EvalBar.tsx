import { formatEval, winPercent, type PositionEval } from '../analysis/analyzeGame'

interface EvalBarProps {
  evaluation: PositionEval
  orientation: 'white' | 'black'
}

/** Vertical bar beside the board: the white share is White's winning chances. */
export function EvalBar({ evaluation, orientation }: EvalBarProps) {
  const white = winPercent(evaluation.cp)
  const whiteAhead = evaluation.cp >= 0
  const whiteAtBottom = orientation === 'white'
  const label = formatEval(evaluation)

  return (
    <div
      className="relative w-6 shrink-0 overflow-hidden rounded-md bg-stone-700 ring-1 ring-white/10"
      title={`Evaluación: ${label}`}
    >
      <div
        className="absolute inset-x-0 bg-stone-100 transition-[height] duration-500 ease-out"
        style={{ height: `${white}%`, [whiteAtBottom ? 'bottom' : 'top']: 0 }}
      />
      <span
        className={`absolute inset-x-0 text-center text-[10px] leading-none font-bold ${
          whiteAhead ? 'text-stone-800' : 'text-stone-100'
        }`}
        style={{ [whiteAhead === whiteAtBottom ? 'bottom' : 'top']: 4 }}
      >
        {label.replace('+', '')}
      </span>
    </div>
  )
}

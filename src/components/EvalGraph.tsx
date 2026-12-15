import type { MouseEvent } from 'react'
import { winPercent, type GameAnalysis } from '../analysis/analyzeGame'
import { CLASSIFICATIONS } from '../analysis/classification'

interface EvalGraphProps {
  analysis: GameAnalysis
  shownPly: number
  onSelectPly: (ply: number) => void
}

const W = 300
const H = 90

/** White's winning chances across the game; dots mark mistakes. Click to jump to a move. */
export function EvalGraph({ analysis, shownPly, onSelectPly }: EvalGraphProps) {
  const plies = analysis.positions.length - 1
  const x = (ply: number) => (plies === 0 ? 0 : (ply / plies) * W)
  const y = (cp: number) => H - (winPercent(cp) / 100) * H

  const line = analysis.positions.map((p, i) => `${x(i).toFixed(1)},${y(p.cp).toFixed(1)}`).join(' L')
  const area = `M0,${H} L${line} L${W},${H} Z`

  const onClick = (e: MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    onSelectPly(Math.round(ratio * plies))
  }

  const marked = analysis.moves.filter((m) =>
    ['brilliant', 'inaccuracy', 'mistake', 'blunder'].includes(m.classification),
  )

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block w-full cursor-pointer rounded-lg"
      onClick={onClick}
      role="img"
      aria-label="Gráfico de ventaja durante la partida"
    >
      <rect width={W} height={H} fill="#44403c" />
      <path d={area} fill="#f5f5f4" />
      <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#a8a29e" strokeWidth={0.5} strokeDasharray="3 3" />
      <line x1={x(shownPly)} x2={x(shownPly)} y1={0} y2={H} stroke="#fcd34d" strokeWidth={1.5} />
      {marked.map((m) => (
        <circle
          key={m.ply}
          cx={x(m.ply)}
          cy={Math.min(H - 4, Math.max(4, y(analysis.positions[m.ply].cp)))}
          r={3.2}
          fill={CLASSIFICATIONS[m.classification].color}
          stroke="#1c1917"
          strokeWidth={1}
        >
          <title>
            {Math.ceil(m.ply / 2)}
            {m.color === 'w' ? '.' : '...'} {m.san} — {CLASSIFICATIONS[m.classification].label}
          </title>
        </circle>
      ))}
    </svg>
  )
}

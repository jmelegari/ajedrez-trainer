import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { CHART, niceTicks, useWidth } from './chartTheme'

export interface LinePoint {
  /** Shown under the value in the tooltip, e.g. "Partida 4 · ganaste al nivel 3". */
  label: string
  value: number
  /** Short x-axis label. */
  tick: string
}

interface LineChartProps {
  data: LinePoint[]
  ariaLabel: string
  height?: number
}

const M = { top: 16, right: 52, bottom: 26, left: 44 }

/** Single-series line with a soft area, an end label, and a crosshair tooltip (also by keyboard). */
export function LineChart({ data, ariaLabel, height = 220 }: LineChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const values = data.map((d) => d.value)
  const ticks = niceTicks(Math.min(...values), Math.max(...values))
  const yMin = ticks[0]
  const yMax = ticks[ticks.length - 1]
  const plotW = Math.max(0, width - M.left - M.right)
  const plotH = height - M.top - M.bottom
  const x = (i: number) => M.left + (data.length <= 1 ? plotW / 2 : (i / (data.length - 1)) * plotW)
  const y = (v: number) => M.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH

  const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(d.value)}`).join(' ')
  const area = `${line} L${x(data.length - 1)},${M.top + plotH} L${x(0)},${M.top + plotH} Z`
  const last = data.length - 1
  const xTicks = [...new Set([0, Math.round(last / 2), last])]

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    setActive(Math.max(0, Math.min(last, Math.round(ratio * last))))
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') setActive((a) => Math.min(last, (a ?? -1) + 1))
    else if (e.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? last + 1) - 1))
    else return
    e.preventDefault()
  }

  const tip = active !== null ? data[active] : null

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          onKeyDown={onKey}
          onFocus={() => setActive(last)}
          onBlur={() => setActive(null)}
          className="block outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-amber-200/50"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={M.left + plotW} y1={y(t)} y2={y(t)} stroke={t === yMin ? CHART.axis : CHART.grid} />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={CHART.textSecondary} className="tabular-nums">
                {t.toLocaleString('es-AR')}
              </text>
            </g>
          ))}
          {xTicks.map((i) => (
            <text key={i} x={x(i)} y={height - 6} textAnchor="middle" fontSize={11} fill={CHART.textSecondary}>
              {data[i].tick}
            </text>
          ))}

          {data.length > 1 && <path d={area} fill={CHART.wash} />}
          {data.length > 1 && (
            <path d={line} fill="none" stroke={CHART.series} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          )}

          {/* End dot with its value: the number this chart is about. */}
          <circle cx={x(last)} cy={y(data[last].value)} r={4} fill={CHART.series} stroke={CHART.surface} strokeWidth={2} />
          <text x={x(last) + 9} y={y(data[last].value)} dy="0.32em" fontSize={12} fontWeight={600} fill={CHART.textPrimary}>
            {data[last].value.toLocaleString('es-AR')}
          </text>

          {active !== null && (
            <g pointerEvents="none">
              <line x1={x(active)} x2={x(active)} y1={M.top} y2={M.top + plotH} stroke={CHART.textSecondary} strokeWidth={1} />
              <circle cx={x(active)} cy={y(data[active].value)} r={5} fill={CHART.seriesHover} stroke={CHART.surface} strokeWidth={2} />
            </g>
          )}

          <rect
            x={M.left}
            y={M.top}
            width={plotW}
            height={plotH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setActive(null)}
          />
        </svg>
      )}

      {tip && active !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-stone-800 px-2.5 py-1.5 shadow-lg ring-1 ring-white/10"
          style={{ left: Math.min(Math.max(x(active), 70), width - 70), top: y(tip.value) - 10 }}
        >
          <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-100">
            <span className="inline-block h-0.5 w-3 rounded" style={{ background: CHART.series }} />
            {tip.value.toLocaleString('es-AR')}
          </p>
          <p className="text-xs whitespace-nowrap text-stone-400">{tip.label}</p>
        </div>
      )}
    </div>
  )
}

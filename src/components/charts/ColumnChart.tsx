import { useState } from 'react'
import { CHART, columnPath, useWidth } from './chartTheme'

export interface Column {
  label: string
  value: number
  tick: string
}

interface ColumnChartProps {
  data: Column[]
  /** Upper end of the scale (the scale starts at 0). */
  max: number
  ticks: number[]
  format: (v: number) => string
  /** Dashed reference line, e.g. the average. */
  reference?: { value: number; name: string }
  ariaLabel: string
  height?: number
}

const M = { top: 14, right: 12, bottom: 26, left: 40 }

/** Columns from one baseline, with an optional dashed reference line; each column has a tooltip. */
export function ColumnChart({ data, max, ticks, format, reference, ariaLabel, height = 220 }: ColumnChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const plotW = Math.max(0, width - M.left - M.right)
  const plotH = height - M.top - M.bottom
  const band = data.length ? plotW / data.length : 0
  const barW = Math.min(24, band * 0.6)
  const y = (v: number) => M.top + plotH - (v / max) * plotH
  const cx = (i: number) => M.left + band * i + band / 2
  const tip = active !== null ? data[active] : null
  const xTicks = [...new Set([0, Math.round((data.length - 1) / 2), data.length - 1])]

  return (
    <div ref={ref} className="relative">
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={M.left + plotW} y1={y(t)} y2={y(t)} stroke={t === 0 ? CHART.axis : CHART.grid} />
              <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={CHART.textSecondary} className="tabular-nums">
                {format(t)}
              </text>
            </g>
          ))}
          {xTicks.map((i) => (
            <text key={i} x={cx(i)} y={height - 6} textAnchor="middle" fontSize={11} fill={CHART.textSecondary}>
              {data[i].tick}
            </text>
          ))}

          {data.map((d, i) => (
            <g
              key={i}
              tabIndex={0}
              role="img"
              aria-label={`${d.label}: ${format(d.value)}`}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="outline-none"
            >
              {/* Hit area: the whole band, much bigger than the bar. */}
              <rect x={M.left + band * i} y={M.top} width={band} height={plotH} fill="transparent" />
              <path
                d={columnPath(cx(i) - barW / 2, y(d.value), barW, Math.max(0, M.top + plotH - y(d.value)))}
                fill={active === i ? CHART.seriesHover : CHART.series}
              />
            </g>
          ))}

          {reference && (
            <g pointerEvents="none">
              <line
                x1={M.left}
                x2={M.left + plotW}
                y1={y(reference.value)}
                y2={y(reference.value)}
                stroke={CHART.textSecondary}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <text
                x={M.left + plotW}
                y={y(reference.value) - 6}
                textAnchor="end"
                fontSize={11}
                fill={CHART.textSecondary}
              >
                {reference.name} {format(reference.value)}
              </text>
            </g>
          )}
        </svg>
      )}

      {tip && active !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-stone-800 px-2.5 py-1.5 shadow-lg ring-1 ring-white/10"
          style={{ left: Math.min(Math.max(cx(active), 70), width - 70), top: y(tip.value) - 8 }}
        >
          <p className="text-sm font-semibold text-stone-100">{format(tip.value)}</p>
          <p className="text-xs whitespace-nowrap text-stone-400">{tip.label}</p>
        </div>
      )}
    </div>
  )
}

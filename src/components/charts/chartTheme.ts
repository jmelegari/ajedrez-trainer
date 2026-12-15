import { useEffect, useRef, useState } from 'react'

/**
 * Chart colors for the app's dark surface (stone-900). One series per chart, so a single
 * series color, validated against this surface (lightness band, chroma, ≥3:1 contrast).
 */
export const CHART = {
  surface: '#1c1917',
  series: '#338ced',
  seriesHover: '#6aabf1',
  /** Area under a line: the series hue as a ~10% wash. */
  wash: 'rgba(51, 140, 237, 0.12)',
  grid: '#303030',
  axis: '#474747',
  textPrimary: '#efefef',
  textSecondary: '#9c9c9c',
}

/** Width of an element, kept up to date, so SVG charts can draw at their real size. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** About `count` round tick values covering [min, max]. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    min -= 1
    max += 1
  }
  const raw = (max - min) / count
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw
  const ticks: number[] = []
  for (let v = Math.floor(min / step) * step; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 100) / 100)
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step)
  return ticks
}

/** Path for a bar with 4px rounded top corners and a square base. */
export function columnPath(x: number, y: number, w: number, h: number, r = 4): string {
  const rr = Math.min(r, w / 2, h)
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`
}

/** Path for a horizontal bar with a rounded right end and a square base on the left. */
export function barPath(x: number, y: number, w: number, h: number, r = 4): string {
  const rr = Math.min(r, h / 2, w)
  return `M${x},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h - rr} Q${x + w},${y + h} ${x + w - rr},${y + h} H${x} Z`
}

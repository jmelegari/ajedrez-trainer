export type Classification =
  | 'brilliant'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'

export interface ClassificationInfo {
  label: string
  /** Short mark shown next to the move. */
  symbol: string
  /** Text color class. */
  text: string
  /** Hex color, for the graph. */
  color: string
  description: string
}

export const CLASSIFICATIONS: Record<Classification, ClassificationInfo> = {
  brilliant: {
    label: 'Brillante',
    symbol: '!!',
    text: 'text-cyan-300',
    color: '#67e8f9',
    description: 'La mejor jugada, y además entregando material.',
  },
  best: { label: 'Mejor', symbol: '★', text: 'text-emerald-400', color: '#34d399', description: 'La jugada que elegía el motor.' },
  excellent: { label: 'Excelente', symbol: '!', text: 'text-green-300', color: '#86efac', description: 'Casi tan buena como la mejor.' },
  good: { label: 'Buena', symbol: '✓', text: 'text-lime-200', color: '#d9f99d', description: 'Jugada correcta, pierde muy poco.' },
  inaccuracy: {
    label: 'Imprecisión',
    symbol: '?!',
    text: 'text-yellow-300',
    color: '#fde047',
    description: 'Había algo claramente mejor.',
  },
  mistake: { label: 'Error', symbol: '?', text: 'text-orange-400', color: '#fb923c', description: 'Empeora bastante tu posición.' },
  blunder: { label: 'Error grave', symbol: '??', text: 'text-red-400', color: '#f87171', description: 'Cambia el rumbo de la partida.' },
}

/** Order for summaries: good to bad. */
export const CLASSIFICATION_ORDER: Classification[] = [
  'brilliant',
  'best',
  'excellent',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
]

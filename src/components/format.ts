const dateFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

/** "14 dic, 23:40" */
export function formatDate(ms: number): string {
  return dateFormat.format(ms)
}

/** "1.240" */
export function formatNumber(n: number): string {
  return n.toLocaleString('es-AR')
}

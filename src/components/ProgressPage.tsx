import { useMemo, type ReactNode } from 'react'
import { ACHIEVEMENTS, unlockedAchievements } from '../history/achievements'
import { PHASE_NAMES, type GameRecord } from '../history/record'
import { averageAccuracy, OUTCOME_SHORT, openingStats, phaseStats } from '../history/stats'
import type { Profile } from '../scoring/profile'
import { CHART } from './charts/chartTheme'
import { ColumnChart } from './charts/ColumnChart'
import { LineChart } from './charts/LineChart'
import { formatDate, formatNumber } from './format'

interface ProgressPageProps {
  games: GameRecord[]
  loaded: boolean
  profile: Profile
  onReview: (game: GameRecord) => void
  onPlay: () => void
  onReset: () => void
}

/** Your rating over time, accuracy, weak phases, openings, achievements and every saved game. */
export function ProgressPage({ games, loaded, profile, onReview, onPlay, onReset }: ProgressPageProps) {
  const stats = useMemo(() => {
    const analysed = games.filter((g) => g.analysis)
    const recentAnalysed = analysed.slice(-30)
    return {
      wins: games.filter((g) => g.outcome === 'win').length,
      draws: games.filter((g) => g.outcome === 'draw').length,
      losses: games.filter((g) => g.outcome === 'loss').length,
      accuracy: averageAccuracy(games),
      bestRating: Math.max(profile.rating, ...games.map((g) => g.ratingAfter)),
      rating: games.length
        ? [
            { tick: 'Inicio', value: games[0].ratingBefore, label: 'Antes de tu primera partida' },
            ...games.map((g, i) => ({
              tick: `#${i + 1}`,
              value: g.ratingAfter,
              label: `Partida ${i + 1} · ${OUTCOME_SHORT[g.outcome]} vs nivel ${g.level}`,
            })),
          ]
        : [],
      accuracySeries: recentAnalysed.map((g) => ({
        tick: `#${games.indexOf(g) + 1}`,
        value: g.analysis!.accuracy,
        label: `Partida ${games.indexOf(g) + 1} · ${formatDate(g.endedAt)}`,
      })),
      phases: phaseStats(games),
      openings: openingStats(games),
      unlocked: unlockedAchievements(games),
    }
  }, [games, profile.rating])

  if (!loaded) return <p className="p-10 text-center text-stone-500">Cargando tu historial…</p>

  if (games.length === 0) {
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <p className="text-5xl">♟️</p>
        <h2 className="mt-4 text-xl font-bold text-stone-100">Todavía no hay partidas</h2>
        <p className="mt-2 text-stone-400">
          Cada partida que termines contra el bot se guarda acá, con su análisis, y vas a ver cómo evoluciona tu juego.
        </p>
        <button
          type="button"
          onClick={onPlay}
          className="mt-6 rounded-lg bg-amber-200 px-5 py-2.5 font-semibold text-stone-900 hover:bg-amber-100"
        >
          Jugar contra el bot
        </button>
      </div>
    )
  }

  const ratingDelta = profile.rating - games[0].ratingBefore
  const worstPhase = [...stats.phases].filter((p) => p.moves >= 10).sort((a, b) => b.per10 - a.per10)[0]
  const maxPer10 = Math.max(1, ...stats.phases.map((p) => p.per10))

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      {/* KPI row */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile label="Tu ELO">
          <p className="text-5xl font-bold text-stone-100">{profile.rating}</p>
          <p className={`mt-1 text-sm font-medium ${ratingDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {ratingDelta >= 0 ? '▲ +' : '▼ '}
            {ratingDelta} desde tu primera partida
          </p>
          <p className="text-xs text-stone-500">Máximo: {stats.bestRating}</p>
        </Tile>
        <Tile label="Partidas">
          <p className="text-3xl font-semibold text-stone-100">{games.length}</p>
          <p className="mt-1 text-sm text-stone-400">
            {stats.wins} ganadas · {stats.draws} tablas · {stats.losses} perdidas
          </p>
        </Tile>
        <Tile label="Precisión media">
          <p className="text-3xl font-semibold text-stone-100">
            {stats.accuracy !== null ? `${stats.accuracy.toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-sm text-stone-400">Últimas 10 partidas analizadas</p>
        </Tile>
        <Tile label="Puntos totales">
          <p className="text-3xl font-semibold text-stone-100">{formatNumber(profile.totalPoints)}</p>
          <p className="mt-1 text-sm text-stone-400">Mejor partida: {formatNumber(profile.bestGamePoints)} pts</p>
        </Tile>
      </section>

      {/* Charts */}
      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Tu ELO" subtitle="Después de cada partida contra el bot">
          <LineChart data={stats.rating} ariaLabel={`Evolución de tu ELO: de ${stats.rating[0].value} a ${profile.rating}`} />
        </Card>
        <Card title="Precisión por partida" subtitle="Últimas 30 partidas analizadas">
          {stats.accuracySeries.length > 0 ? (
            <ColumnChart
              data={stats.accuracySeries}
              max={100}
              ticks={[0, 25, 50, 75, 100]}
              format={(v) => `${Math.round(v)}%`}
              reference={stats.accuracy !== null ? { value: stats.accuracy, name: 'Promedio' } : undefined}
              ariaLabel="Precisión de cada partida analizada"
            />
          ) : (
            <p className="py-16 text-center text-sm text-stone-500">Todavía no hay partidas analizadas.</p>
          )}
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Errores por fase" subtitle="Imprecisiones, errores y errores graves cada 10 jugadas tuyas">
          <div className="space-y-3 py-2">
            {stats.phases.map((p) => (
              <div key={p.phase} className="grid grid-cols-[6.5rem_1fr] items-center gap-3">
                <span className="text-sm text-stone-300">{PHASE_NAMES[p.phase]}</span>
                <div
                  className="flex items-center gap-2"
                  title={`${p.errors.inaccuracy} imprecisiones, ${p.errors.mistake} errores, ${p.errors.blunder} errores graves en ${p.moves} jugadas`}
                >
                  {p.moves > 0 ? (
                    <>
                      <div
                        className="h-4 rounded-r"
                        style={{ width: `${(p.per10 / maxPer10) * 85}%`, minWidth: 2, background: CHART.series }}
                      />
                      <span className="text-sm font-semibold text-stone-100 tabular-nums">{p.per10.toFixed(1)}</span>
                    </>
                  ) : (
                    <span className="text-sm text-stone-500">Sin jugadas todavía</span>
                  )}
                </div>
              </div>
            ))}
          </div>
          {worstPhase && worstPhase.per10 > 0 && (
            <p className="mt-2 rounded-lg bg-white/5 px-3 py-2 text-sm text-stone-300">
              💡 Donde más fallás: <strong className="text-stone-100">{PHASE_NAMES[worstPhase.phase].toLowerCase()}</strong>
              . Revisá esas partidas con el análisis para ver qué convenía jugar.
            </p>
          )}
        </Card>

        <Card title="Tus aperturas" subtitle="Las primeras jugadas que más se repiten">
          {stats.openings.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-stone-400">
                  <th className="pb-2 font-medium">Jugadas</th>
                  <th className="pb-2 text-right font-medium">Partidas</th>
                  <th className="pb-2 text-right font-medium">G / T / P</th>
                  <th className="pb-2 text-right font-medium">Precisión</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {stats.openings.map((o) => (
                  <tr key={o.key} className="border-t border-white/5">
                    <td className="py-1.5 font-mono text-stone-200">{o.key}</td>
                    <td className="py-1.5 text-right text-stone-300">{o.games}</td>
                    <td className="py-1.5 text-right text-stone-300">
                      {o.wins} / {o.draws} / {o.losses}
                    </td>
                    <td className="py-1.5 text-right text-stone-300">
                      {o.accuracy !== null ? `${o.accuracy.toFixed(0)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-8 text-center text-sm text-stone-500">Jugá partidas un poco más largas para ver tus aperturas.</p>
          )}
        </Card>
      </section>

      <Card title="Logros" subtitle={`${stats.unlocked.size} de ${ACHIEVEMENTS.length} desbloqueados`}>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {ACHIEVEMENTS.map((a) => {
            const by = stats.unlocked.get(a.id)
            return (
              <li
                key={a.id}
                className={`flex items-start gap-3 rounded-lg p-3 ring-1 ${
                  by ? 'bg-amber-200/10 ring-amber-200/30' : 'bg-stone-800/40 ring-white/5'
                }`}
              >
                <span className={`text-2xl ${by ? '' : 'opacity-30 grayscale'}`}>{a.icon}</span>
                <div>
                  <p className={`text-sm font-semibold ${by ? 'text-amber-100' : 'text-stone-400'}`}>{a.name}</p>
                  <p className="text-xs text-stone-500">{a.description}</p>
                  {by && <p className="mt-0.5 text-xs text-amber-200/70">✓ {formatDate(by.endedAt)}</p>}
                </div>
              </li>
            )
          })}
        </ul>
      </Card>

      <Card title="Historial" subtitle="Elegí una partida para repasarla con el análisis">
        {/* Phones: one compact row per game. */}
        <ul className="max-h-[28rem] divide-y divide-white/5 overflow-y-auto sm:hidden">
          {[...games].reverse().map((g) => {
            const delta = g.ratingAfter - g.ratingBefore
            return (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => onReview(g)}
                  className="flex w-full items-center gap-3 py-2.5 text-left text-sm tabular-nums active:bg-white/5"
                >
                  <span className="min-w-0 flex-1">
                    <span
                      className={`font-medium ${
                        g.outcome === 'win' ? 'text-emerald-400' : g.outcome === 'loss' ? 'text-red-400' : 'text-stone-300'
                      }`}
                    >
                      {g.outcome === 'win' ? '✓ ' : g.outcome === 'loss' ? '✗ ' : '= '}
                      {OUTCOME_SHORT[g.outcome]}
                    </span>
                    <span className="text-stone-400"> · Nivel {g.level} · {g.humanColor === 'w' ? 'Blancas' : 'Negras'}</span>
                    <span className="block text-xs text-stone-500">
                      {formatDate(g.endedAt)} · {Math.ceil(g.sans.length / 2)} {Math.ceil(g.sans.length / 2) === 1 ? 'jugada' : 'jugadas'}
                      {g.analysis && ` · ${g.analysis.accuracy.toFixed(1)}% · ${g.analysis.points} pts`}
                    </span>
                  </span>
                  <span className="text-right text-stone-300">
                    {g.ratingAfter}
                    <span className={`block text-xs ${delta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {delta >= 0 ? '+' : ''}
                      {delta}
                    </span>
                  </span>
                  <span className="text-stone-500" aria-hidden>›</span>
                </button>
              </li>
            )
          })}
        </ul>
        <div className="max-h-[28rem] overflow-y-auto max-sm:hidden">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-stone-900">
              <tr className="text-left text-xs text-stone-400">
                <th className="pb-2 font-medium">#</th>
                <th className="pb-2 font-medium">Fecha</th>
                <th className="pb-2 font-medium">Color</th>
                <th className="pb-2 font-medium">Nivel</th>
                <th className="pb-2 font-medium">Resultado</th>
                <th className="pb-2 text-right font-medium">Jugadas</th>
                <th className="pb-2 text-right font-medium">Precisión</th>
                <th className="pb-2 text-right font-medium">Puntos</th>
                <th className="pb-2 text-right font-medium">ELO</th>
                <th />
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...games].reverse().map((g) => {
                const n = games.indexOf(g) + 1
                const delta = g.ratingAfter - g.ratingBefore
                return (
                  <tr key={g.id} className="border-t border-white/5 hover:bg-white/5">
                    <td className="py-2 text-stone-500">{n}</td>
                    <td className="py-2 text-stone-300">{formatDate(g.endedAt)}</td>
                    <td className="py-2 text-stone-300">{g.humanColor === 'w' ? 'Blancas' : 'Negras'}</td>
                    <td className="py-2 text-stone-300">{g.level}</td>
                    <td className="py-2">
                      <span
                        className={
                          g.outcome === 'win' ? 'text-emerald-400' : g.outcome === 'loss' ? 'text-red-400' : 'text-stone-300'
                        }
                      >
                        {g.outcome === 'win' ? '✓ ' : g.outcome === 'loss' ? '✗ ' : '= '}
                        {OUTCOME_SHORT[g.outcome]}
                      </span>
                    </td>
                    <td className="py-2 text-right text-stone-300">{Math.ceil(g.sans.length / 2)}</td>
                    <td className="py-2 text-right text-stone-300">
                      {g.analysis ? `${g.analysis.accuracy.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-2 text-right text-stone-300">{g.analysis ? g.analysis.points : '—'}</td>
                    <td className="py-2 text-right text-stone-300">
                      {g.ratingAfter}{' '}
                      <span className={delta >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        ({delta >= 0 ? '+' : ''}
                        {delta})
                      </span>
                    </td>
                    <td className="py-2 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => onReview(g)}
                        className="rounded-md bg-stone-800 px-2.5 py-1 text-xs font-medium text-stone-200 hover:bg-stone-700"
                      >
                        Ver
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            if (confirm('¿Borrar todo tu progreso? Se pierden todas las partidas guardadas, tu ELO y tus puntos. No se puede deshacer.'))
              onReset()
          }}
          className="rounded-lg px-3 py-1.5 text-xs text-stone-500 hover:bg-red-500/10 hover:text-red-300"
        >
          Borrar todo mi progreso
        </button>
      </div>
    </main>
  )
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-stone-900 p-4 ring-1 ring-white/5">
      <p className="mb-1 text-xs font-semibold tracking-wider text-stone-400 uppercase">{label}</p>
      {children}
    </div>
  )
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-stone-900 p-4 ring-1 ring-white/5">
      <h2 className="font-semibold text-stone-100">{title}</h2>
      {subtitle && <p className="mb-3 text-sm text-stone-400">{subtitle}</p>}
      {children}
    </section>
  )
}

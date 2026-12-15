import type { Achievement } from '../history/achievements'
import type { Profile } from '../scoring/profile'
import { STREAK_START, type ScoreBreakdown } from '../scoring/score'

interface ScoreCardProps {
  /** Null while the analysis is still running. */
  score: ScoreBreakdown | null
  ratingChange: Profile['lastGame']
  profile: Profile
  /** Achievements this game unlocked. */
  newAchievements?: Achievement[]
}

const OUTCOME_TEXT = { win: 'Victoria', draw: 'Tablas', loss: 'Derrota' } as const

/** Points earned this game, where they came from, and your new rating. */
export function ScoreCard({ score, ratingChange, profile, newAchievements = [] }: ScoreCardProps) {
  const delta = ratingChange ? ratingChange.ratingAfter - ratingChange.ratingBefore : 0

  return (
    <div className="rounded-xl bg-linear-to-br from-amber-200/15 to-stone-900 p-4 ring-1 ring-amber-200/30">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-amber-200/80 uppercase">Puntos de la partida</p>
          {score ? (
            <p className="text-4xl font-black text-amber-100 tabular-nums">{score.total}</p>
          ) : (
            <p className="animate-pulse py-2 text-sm text-stone-400">Calculando con el análisis…</p>
          )}
        </div>
        {ratingChange && (
          <div className="text-right">
            <p className="text-xs font-semibold tracking-wider text-stone-400 uppercase">Tu ELO</p>
            <p className="text-2xl font-bold text-stone-100 tabular-nums">{ratingChange.ratingAfter}</p>
            <p
              className={`text-sm font-semibold tabular-nums ${
                delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-red-400' : 'text-stone-400'
              }`}
            >
              {delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '= '}
              {delta}
            </p>
          </div>
        )}
      </div>

      {score && (
        <dl className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
          <Row
            label={`Tus jugadas (${score.movesCounted})`}
            value={score.movePoints}
          />
          {score.streakBonus > 0 && (
            <Row label={`Rachas (mejor: ${score.bestStreak} buenas seguidas)`} value={score.streakBonus} />
          )}
          <Row label="Multiplicador por nivel" value={`×${score.multiplier}`} muted />
          <Row label="Subtotal de juego" value={score.playPoints} />
          <Row label={`Resultado: ${OUTCOME_TEXT[score.outcome]}`} value={score.resultPoints} />
          {score.undos > 0 && <Row label={`Deshacer (${score.undos})`} value={-score.undoPenalty} />}
        </dl>
      )}

      {score && score.bestStreak < STREAK_START && (
        <p className="mt-2 text-xs text-stone-500">
          Tip: con {STREAK_START} jugadas buenas seguidas empezás a sumar bonus de racha.
        </p>
      )}

      {newAchievements.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3">
          {newAchievements.map((a) => (
            <p key={a.id} className="flex items-center gap-2 rounded-lg bg-amber-200/10 px-2.5 py-1.5 text-sm">
              <span className="text-lg">{a.icon}</span>
              <span>
                <span className="font-semibold text-amber-100">¡Logro desbloqueado! {a.name}</span>
                <span className="block text-xs text-stone-400">{a.description}</span>
              </span>
            </p>
          ))}
        </div>
      )}

      <p className="mt-3 border-t border-white/10 pt-2 text-xs text-stone-400">
        Total acumulado: <span className="font-semibold text-stone-200">{profile.totalPoints.toLocaleString('es-AR')}</span>{' '}
        pts · {profile.games} {profile.games === 1 ? 'partida' : 'partidas'} ({profile.wins}G {profile.draws}T{' '}
        {profile.losses}P)
      </p>
    </div>
  )
}

function Row({ label, value, muted }: { label: string; value: number | string; muted?: boolean }) {
  const n = typeof value === 'number' ? value : null
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-stone-400">{label}</dt>
      <dd
        className={`font-mono font-semibold tabular-nums ${
          muted || n === null ? 'text-stone-300' : n > 0 ? 'text-emerald-300' : n < 0 ? 'text-red-300' : 'text-stone-400'
        }`}
      >
        {n !== null && n > 0 ? `+${n}` : value}
      </dd>
    </div>
  )
}

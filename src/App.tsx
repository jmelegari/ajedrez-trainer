import type { Color } from 'chess.js'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGameAnalysis } from './analysis/useGameAnalysis'
import { AnalysisProgress, AnalysisSummary, MoveInsight } from './components/AnalysisPanels'
import { AnalysisTimeline } from './components/AnalysisTimeline'
import { EvalBar } from './components/EvalBar'
import { EvalGraph } from './components/EvalGraph'
import { GameBoard } from './components/GameBoard'
import { LevelPicker } from './components/LevelPicker'
import { MoveList } from './components/MoveList'
import { NewGameDialog } from './components/NewGameDialog'
import { PlayerBar } from './components/PlayerBar'
import { ScoreCard } from './components/ScoreCard'
import { getLevel } from './engine/difficulty'
import { getBotEngine } from './engine/stockfish'
import { getMaterial } from './game/material'
import { loadSettings, resolveColor, saveSettings, type ActiveGame, type GameSettings } from './game/settings'
import { colorName, describeStatus } from './game/status'
import { useBot } from './game/useBot'
import { useChessGame } from './game/useChessGame'
import { ProgressPage } from './components/ProgressPage'
import { ReviewCard } from './components/ReviewCard'
import { newAchievementsFor } from './history/achievements'
import { summarizeAnalysis, type GameRecord } from './history/record'
import { useHistory } from './history/useHistory'
import { recordPoints, recordResult, resetProfile, useProfile } from './scoring/profile'
import { outcomeFor, scoreGame } from './scoring/score'

const opposite = (c: Color): Color => (c === 'w' ? 'b' : 'w')

export default function App() {
  const chess = useChessGame()
  const { moves, status, shownPly, shownFen, isLive, goToPly } = chess

  const [settings, setSettings] = useState<GameSettings>(loadSettings)
  /** Null until the first game starts. */
  const [active, setActive] = useState<ActiveGame | null>(null)
  const [dialogOpen, setDialogOpen] = useState(true)
  const [orientation, setOrientation] = useState<'white' | 'black'>('white')
  const [copied, setCopied] = useState(false)
  const [profile, updateProfile] = useProfile()
  const history = useHistory()
  const [page, setPage] = useState<'play' | 'progress'>('play')

  const vsBot = active?.mode === 'bot'
  /** Looking at a saved game from the history. */
  const reviewing = active?.mode === 'review'
  const human = active?.humanColor ?? 'w'
  /** Whose side the texts take: yours against the bot, nobody's in a 2-player game. */
  const you = vsBot || reviewing ? human : undefined
  const level = active?.level ?? settings.level

  const { thinking } = useBot({
    enabled: vsBot,
    botColor: opposite(human),
    level,
    fen: chess.fen,
    isOver: status.isOver,
    makeMove: chess.makeMove,
  })

  const analysis = useGameAnalysis(moves)
  const report = analysis.result
  const bestHere = report?.positions[shownPly]?.bestMove
  const arrows = bestHere
    ? [{ startSquare: bestHere.slice(0, 2), endSquare: bestHere.slice(2, 4), color: 'rgba(52, 211, 153, 0.85)' }]
    : undefined
  const sideNames: Record<Color, string> = you
    ? { w: human === 'w' ? 'Vos' : 'Bot', b: human === 'b' ? 'Vos' : 'Bot' }
    : { w: 'Blancas', b: 'Negras' }

  // Against the bot, a finished game is rated right away and analysed automatically:
  // its points come from the analysis. A game opened from the history is analysed too.
  const autoAnalyzedId = useRef<string | null>(null)
  const startAnalysis = analysis.start
  useEffect(() => {
    if (!active || active.mode === 'local' || !status.isOver) return
    if (active.mode === 'bot') {
      const opponentElo = getLevel(active.minLevel).elo
      updateProfile((p) => recordResult(p, active.id, opponentElo, outcomeFor(status.result, active.humanColor)))
    }
    if (autoAnalyzedId.current !== active.id) {
      autoAnalyzedId.current = active.id
      startAnalysis()
    }
  }, [active, status.isOver, status.result, updateProfile, startAnalysis])

  const score = useMemo(
    () =>
      active?.mode === 'bot' && status.isOver && report
        ? scoreGame({
            analysis: report,
            you: active.humanColor,
            result: status.result,
            level: active.minLevel,
            undos: active.undos,
          })
        : null,
    [active, status.isOver, status.result, report],
  )
  useEffect(() => {
    if (active && score) updateProfile((p) => recordPoints(p, active.id, score.total))
  }, [active, score, updateProfile])
  const ratingChange = active && profile.lastGame?.id === active.id ? profile.lastGame : null

  // Save the finished game in the history, and again with its analysis once that is done.
  const saveGame = history.save
  useEffect(() => {
    if (!active || active.mode !== 'bot' || !status.isOver || !ratingChange) return
    const record: GameRecord = {
      id: active.id,
      endedAt: ratingChange.endedAt ?? Date.now(),
      humanColor: active.humanColor,
      level: active.minLevel,
      botElo: getLevel(active.minLevel).elo,
      result: status.result,
      outcome: outcomeFor(status.result, active.humanColor),
      reason: status.reason,
      sans: moves.map((m) => m.san),
      undos: active.undos,
      ratingBefore: ratingChange.ratingBefore,
      ratingAfter: ratingChange.ratingAfter,
      analysis: score && report ? summarizeAnalysis(moves, report, active.humanColor, score) : undefined,
    }
    saveGame(record).catch((err) => console.error('No se pudo guardar la partida', err))
  }, [active, status.isOver, status.result, status.reason, ratingChange, moves, score, report, saveGame])

  const newAchievements = useMemo(
    () => (vsBot && active && score ? newAchievementsFor(history.games, active.id) : []),
    [vsBot, active, score, history.games],
  )
  const reviewedRecord = reviewing ? history.games.find((g) => g.id === active?.id) : undefined

  const material = useMemo(() => getMaterial(shownFen), [shownFen])
  const { title, detail } = describeStatus(status, you)
  const shownTurn: Color = shownFen.split(' ')[1] === 'b' ? 'b' : 'w'

  const flip = () => setOrientation((o) => (o === 'white' ? 'black' : 'white'))

  // Keyboard: ← → to step through moves, Home/End for start/live, F to flip.
  useEffect(() => {
    if (dialogOpen || page !== 'play') return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowLeft') goToPly(shownPly - 1)
      else if (e.key === 'ArrowRight') goToPly(shownPly + 1)
      else if (e.key === 'Home') goToPly(0)
      else if (e.key === 'End') goToPly(moves.length)
      else if (e.key.toLowerCase() === 'f') flip()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialogOpen, page, goToPly, shownPly, moves.length])

  const startGame = (s: GameSettings) => {
    saveSettings(s)
    setSettings(s)
    const humanColor = s.mode === 'bot' ? resolveColor(s.colorChoice) : 'w'
    setActive({ id: crypto.randomUUID(), mode: s.mode, humanColor, level: s.level, minLevel: s.level, undos: 0 })
    setOrientation(humanColor === 'w' ? 'white' : 'black')
    if (s.mode === 'bot') getBotEngine().newGame()
    chess.reset()
    setDialogOpen(false)
  }

  /** Opens a saved game on the board, to go through it with the analysis. */
  const openReview = (record: GameRecord) => {
    setActive({
      id: record.id,
      mode: 'review',
      humanColor: record.humanColor,
      level: record.level,
      minLevel: record.level,
      undos: record.undos,
    })
    setOrientation(record.humanColor === 'w' ? 'white' : 'black')
    chess.load(record.sans, record.reason === 'resign' ? { result: record.result, reason: 'resign' } : null)
    setDialogOpen(false)
    setPage('play')
    window.scrollTo(0, 0)
  }

  const resetProgress = async () => {
    await history.clear()
    updateProfile(() => resetProfile())
  }

  const changeLevel = (newLevel: number) => {
    if (!active) return
    setActive({ ...active, level: newLevel, minLevel: Math.min(active.minLevel, newLevel) })
    const next = { ...settings, level: newLevel }
    setSettings(next)
    saveSettings(next)
  }

  // Against the bot, undo goes back to your last turn (your move and its reply).
  const humanMoveCount = vsBot ? (human === 'w' ? Math.ceil(moves.length / 2) : Math.floor(moves.length / 2)) : moves.length
  // Against the bot each undo costs points, and a finished game can no longer be taken back.
  const canUndo = humanMoveCount > 0 && !reviewing && !(vsBot && status.isOver)
  const undo = () => {
    chess.undo(vsBot && status.turn === human ? 2 : 1)
    if (active && vsBot) setActive({ ...active, undos: active.undos + 1 })
  }

  const resign = () => {
    if (vsBot) {
      if (confirm('¿Abandonar la partida?')) chess.resign(human)
    } else if (confirm(`¿Las ${colorName(status.turn)} abandonan la partida?`)) {
      chess.resign(status.turn)
    }
  }

  const copyPgn = async () => {
    await navigator.clipboard.writeText(chess.pgn())
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const top: Color = orientation === 'white' ? 'b' : 'w'
  const bottom = opposite(top)
  const bar = (c: Color) => {
    const isBot = you !== undefined && c !== human
    const levelInfo = getLevel(level)
    const name = !you
      ? colorName(c)
      : isBot
        ? `Bot · Nivel ${levelInfo.level} (${levelInfo.name})`
        : `Vos (${profile.rating})`
    return (
      <PlayerBar
        color={c}
        name={name}
        material={material[c]}
        isToMove={!status.isOver && shownTurn === c}
        thinking={isBot && thinking}
      />
    )
  }

  return (
    <div className="min-h-screen">
      {/* Above the new-game dialog, so "Progreso" is reachable before starting a game. */}
      <header className="relative z-[60] border-b border-white/5 bg-stone-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-6">
            <h1 className="text-lg font-bold tracking-tight whitespace-nowrap text-stone-100" title="Ajedrez Trainer">
              <span className="text-amber-200 sm:mr-2">♞</span>
              <span className="hidden sm:inline">Ajedrez Trainer</span>
            </h1>
            <nav className="flex gap-1 text-sm">
              <NavTab active={page === 'play'} onClick={() => setPage('play')}>Jugar</NavTab>
              <NavTab active={page === 'progress'} onClick={() => setPage('progress')}>Progreso</NavTab>
            </nav>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {active && page === 'play' && (
              <span className="hidden rounded-full bg-white/5 px-3 py-1 text-stone-400 sm:inline">
                {vsBot
                  ? `Contra el bot · Nivel ${level}`
                  : reviewing
                    ? 'Revisando una partida guardada'
                    : '2 jugadores en esta compu'}
              </span>
            )}
            <span
              className="rounded-full bg-amber-200/10 px-3 py-1 font-semibold whitespace-nowrap text-amber-200"
              title={`${profile.games} partidas contra el bot · ${profile.wins} ganadas, ${profile.draws} tablas, ${profile.losses} perdidas`}
            >
              ELO {profile.rating} · {profile.totalPoints.toLocaleString('es-AR')} pts
            </span>
          </div>
        </div>
      </header>

      {page === 'progress' ? (
        <ProgressPage
          games={history.games}
          loaded={history.loaded}
          profile={profile}
          onReview={openReview}
          onPlay={() => {
            setPage('play')
            setDialogOpen(true)
          }}
          onReset={resetProgress}
        />
      ) : (
      <main className="mx-auto grid max-w-6xl gap-4 px-3 py-4 sm:gap-6 sm:px-6 sm:py-6 lg:grid-cols-[auto_minmax(300px,360px)] lg:items-start">
        <section className="mx-auto w-[min(92vw,calc(100vh-170px),680px)]">
          {bar(top)}
          <div className="flex gap-2">
            {report && <EvalBar evaluation={report.positions[shownPly]} orientation={orientation} />}
            <div className="min-w-0 flex-1">
              <GameBoard
                fen={shownFen}
                orientation={orientation}
                lastMove={chess.shownLastMove}
                interactive={active !== null && isLive && !status.isOver && !thinking}
                movableColor={vsBot ? human : 'both'}
                onMove={chess.makeMove}
                arrows={arrows}
              />
            </div>
          </div>
          {bar(bottom)}
          {report && <AnalysisTimeline analysis={report} shownPly={shownPly} onSelectPly={goToPly} you={you} />}
          {report && (
            <div className="max-lg:hidden">
              <AnalysisSummary analysis={report} names={sideNames} />
            </div>
          )}
        </section>

        {/* During play the panel matches the board height; the analysis view is taller and scrolls with the page. */}
        <aside className={`flex flex-col gap-4 ${report ? '' : 'lg:h-[min(calc(100vh-90px),760px)]'}`}>
          <div
            className={`rounded-xl p-4 ring-1 max-lg:-order-2 ${
              status.isOver ? 'bg-amber-200/10 ring-amber-200/40' : 'bg-stone-900 ring-white/5'
            }`}
          >
            <p className={`text-xl font-bold ${status.isOver ? 'text-amber-200' : 'text-stone-100'}`}>{title}</p>
            <p
              className={`text-sm ${status.inCheck && !status.isOver ? 'font-semibold text-red-400' : 'text-stone-400'}`}
            >
              {detail}
              {status.isOver && <span className="ml-2 font-mono text-stone-300">{status.result}</span>}
            </p>
            {!isLive && (
              <button
                type="button"
                onClick={() => goToPly(moves.length)}
                className="mt-3 w-full rounded-lg bg-amber-200/15 px-3 py-1.5 text-sm text-amber-100 hover:bg-amber-200/25"
              >
                Estás viendo la jugada {shownPly} · volver a la posición actual
              </button>
            )}
            {status.isOver && active?.mode === 'local' && !report && !analysis.running && moves.length > 0 && (
              <button
                type="button"
                onClick={analysis.start}
                className="mt-3 w-full rounded-lg bg-amber-200 px-3 py-2 font-semibold text-stone-900 hover:bg-amber-100"
              >
                🔍 Analizar partida
              </button>
            )}
            {analysis.error && <p className="mt-2 text-sm text-red-400">{analysis.error}</p>}
          </div>

          {vsBot && status.isOver && (
            <ScoreCard score={score} ratingChange={ratingChange} profile={profile} newAchievements={newAchievements} />
          )}

          {reviewing && <ReviewCard record={reviewedRecord} onBack={() => setPage('progress')} />}

          {analysis.running && <AnalysisProgress progress={analysis.progress} />}

          {report && (
            <>
              <MoveInsight analysis={report} shownPly={shownPly} onSelectPly={goToPly} />
              <EvalGraph analysis={report} shownPly={shownPly} onSelectPly={goToPly} />
            </>
          )}

          {vsBot && !status.isOver && (
            <div className="rounded-xl bg-stone-900 p-4 ring-1 ring-white/5">
              <LevelPicker level={level} onChange={changeLevel} compact />
              <p className="mt-2 text-xs text-stone-500">El cambio se aplica desde la próxima jugada del bot.</p>
            </div>
          )}

          <div
            className={`flex min-h-36 flex-1 flex-col overflow-hidden rounded-xl bg-stone-900 ring-1 ring-white/5 lg:min-h-48 ${
              report ? 'max-h-80' : 'max-lg:max-h-64'
            }`}
          >
            <div className="flex-1 overflow-y-auto" data-move-scroll>
              <MoveList
                moves={moves}
                shownPly={shownPly}
                onSelectPly={goToPly}
                classifications={report?.moves.map((m) => m.classification)}
              />
            </div>
            <div className="grid grid-cols-4 gap-1 border-t border-white/5 p-2">
              <NavButton label="Inicio" disabled={shownPly === 0} onClick={() => goToPly(0)}>⏮</NavButton>
              <NavButton label="Anterior (←)" disabled={shownPly === 0} onClick={() => goToPly(shownPly - 1)}>◀</NavButton>
              <NavButton label="Siguiente (→)" disabled={isLive} onClick={() => goToPly(shownPly + 1)}>▶</NavButton>
              <NavButton label="Actual" disabled={isLive} onClick={() => goToPly(moves.length)}>⏭</NavButton>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 max-lg:-order-1">
            <ActionButton onClick={() => setDialogOpen(true)} primary>Nueva partida</ActionButton>
            <ActionButton onClick={undo} disabled={!canUndo}>
              Deshacer
            </ActionButton>
            <ActionButton onClick={flip}>Girar tablero</ActionButton>
            <ActionButton onClick={resign} disabled={!active || status.isOver || moves.length === 0}>
              Abandonar
            </ActionButton>
            <ActionButton onClick={copyPgn} disabled={moves.length === 0} wide>
              {copied ? '¡PGN copiado!' : 'Copiar PGN'}
            </ActionButton>
          </div>

          {report && (
            <div className="lg:hidden">
              <AnalysisSummary analysis={report} names={sideNames} />
            </div>
          )}
        </aside>
      </main>
      )}

      <footer className="mx-auto max-w-6xl px-3 pt-2 pb-8 sm:px-6 text-xs text-stone-500">
        Motor de ajedrez: <FooterLink href="https://github.com/official-stockfish/Stockfish">Stockfish</FooterLink> 19
        (versión web <FooterLink href="https://github.com/nmrugg/stockfish.js">stockfish.js</FooterLink>), software libre bajo
        licencia <FooterLink href={`${import.meta.env.BASE_URL}stockfish/COPYING.txt`}>GPL-3.0</FooterLink>. · Código de
        esta app: <FooterLink href="https://github.com/jmelegari/ajedrez-trainer">GitHub</FooterLink>
      </footer>

      {dialogOpen && page === 'play' && (
        <NewGameDialog
          initial={settings}
          onStart={startGame}
          onCancel={active ? () => setDialogOpen(false) : undefined}
        />
      )}
    </div>
  )
}

function NavButton(props: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className="rounded-lg py-1.5 text-stone-300 transition hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {props.children}
    </button>
  )
}

function ActionButton(props: {
  onClick: () => void
  disabled?: boolean
  primary?: boolean
  wide?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      onClick={props.onClick}
      className={`rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
        props.wide ? 'col-span-2' : ''
      } ${
        props.primary
          ? 'bg-amber-200 text-stone-900 hover:bg-amber-100'
          : 'bg-stone-800 text-stone-200 hover:bg-stone-700'
      }`}
    >
      {props.children}
    </button>
  )
}

function NavTab(props: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-current={props.active ? 'page' : undefined}
      onClick={props.onClick}
      className={`rounded-lg px-3 py-1.5 font-medium transition ${
        props.active ? 'bg-white/10 text-stone-100' : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
      }`}
    >
      {props.children}
    </button>
  )
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline decoration-stone-600 underline-offset-2 hover:text-stone-300">
      {children}
    </a>
  )
}

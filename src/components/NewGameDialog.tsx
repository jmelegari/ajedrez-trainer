import { useState, type ReactNode } from 'react'
import { defaultPieces } from 'react-chessboard'
import type { ColorChoice, GameMode, GameSettings } from '../game/settings'
import { LevelPicker } from './LevelPicker'

interface NewGameDialogProps {
  initial: GameSettings
  onStart: (settings: GameSettings) => void
  /** Omitted when there is no game to go back to. */
  onCancel?: () => void
}

/** Choose who to play against, your color and the bot's level. */
export function NewGameDialog({ initial, onStart, onCancel }: NewGameDialogProps) {
  const [settings, setSettings] = useState(initial)
  const set = (patch: Partial<GameSettings>) => setSettings((s) => ({ ...s, ...patch }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-stone-900 p-6 shadow-2xl ring-1 ring-white/10">
        <h2 className="mb-5 text-xl font-bold text-stone-100">Nueva partida</h2>

        <Section title="Rival">
          <div className="grid grid-cols-2 gap-2">
            <Choice<GameMode> value="bot" current={settings.mode} onPick={(mode) => set({ mode })}>
              🤖 Contra el bot
            </Choice>
            <Choice<GameMode> value="local" current={settings.mode} onPick={(mode) => set({ mode })}>
              👥 2 jugadores
            </Choice>
          </div>
        </Section>

        {settings.mode === 'bot' && (
          <>
            <Section title="Jugás con">
              <div className="grid grid-cols-3 gap-2">
                <Choice<ColorChoice> value="w" current={settings.colorChoice} onPick={(colorChoice) => set({ colorChoice })}>
                  <PieceIcon piece="wK" /> Blancas
                </Choice>
                <Choice<ColorChoice> value="random" current={settings.colorChoice} onPick={(colorChoice) => set({ colorChoice })}>
                  🎲 Al azar
                </Choice>
                <Choice<ColorChoice> value="b" current={settings.colorChoice} onPick={(colorChoice) => set({ colorChoice })}>
                  <PieceIcon piece="bK" /> Negras
                </Choice>
              </div>
            </Section>

            <Section title="Dificultad del bot">
              <LevelPicker level={settings.level} onChange={(level) => set({ level })} />
              <p className="mt-2 text-xs text-stone-500">Podés cambiarla también durante la partida.</p>
            </Section>
          </>
        )}

        <div className="mt-6 flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-lg bg-stone-800 px-4 py-2.5 font-medium text-stone-200 hover:bg-stone-700"
            >
              Cancelar
            </button>
          )}
          <button
            type="button"
            autoFocus
            onClick={() => onStart(settings)}
            className="flex-[2] rounded-lg bg-amber-200 px-4 py-2.5 font-semibold text-stone-900 hover:bg-amber-100"
          >
            Empezar
          </button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 text-xs font-semibold tracking-wider text-stone-400 uppercase">{title}</h3>
      {children}
    </section>
  )
}

function Choice<T extends string>(props: { value: T; current: T; onPick: (v: T) => void; children: ReactNode }) {
  const active = props.value === props.current
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => props.onPick(props.value)}
      className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium ring-1 transition ${
        active
          ? 'bg-amber-200/15 text-amber-100 ring-amber-200/60'
          : 'bg-stone-800 text-stone-300 ring-transparent hover:bg-stone-700'
      }`}
    >
      {props.children}
    </button>
  )
}

function PieceIcon({ piece }: { piece: string }) {
  return <span className="inline-block size-5">{defaultPieces[piece]?.()}</span>
}

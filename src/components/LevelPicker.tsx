import { getLevel, MAX_LEVEL, MIN_LEVEL } from '../engine/difficulty'

interface LevelPickerProps {
  level: number
  onChange: (level: number) => void
  compact?: boolean
}

/** Slider for the bot level, with its name and rough Elo. */
export function LevelPicker({ level, onChange, compact }: LevelPickerProps) {
  const info = getLevel(level)
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className={compact ? 'text-sm font-semibold text-stone-100' : 'text-lg font-bold text-stone-100'}>
          Nivel {info.level} · {info.name}
        </span>
        <span className="text-xs text-stone-400">≈ {info.elo} ELO</span>
      </div>
      <div className="flex items-center gap-2">
        <StepButton label="Bajar nivel" disabled={level <= MIN_LEVEL} onClick={() => onChange(level - 1)}>
          −
        </StepButton>
        <input
          type="range"
          min={MIN_LEVEL}
          max={MAX_LEVEL}
          step={1}
          value={level}
          aria-label="Nivel del bot"
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-2 flex-1 cursor-pointer accent-amber-300"
        />
        <StepButton label="Subir nivel" disabled={level >= MAX_LEVEL} onClick={() => onChange(level + 1)}>
          +
        </StepButton>
      </div>
    </div>
  )
}

function StepButton(props: { label: string; disabled: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-label={props.label}
      title={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className="flex size-7 items-center justify-center rounded-md bg-stone-800 text-stone-200 transition hover:bg-stone-700 disabled:opacity-30"
    >
      {props.children}
    </button>
  )
}

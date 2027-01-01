import { useState } from 'react'

interface ProjectionFieldProps {
  readonly id: string
  readonly label: string
  readonly value: number
  readonly min: number
  readonly max?: number
  readonly step?: string
  readonly hint?: string
  readonly onChange: (value: number) => void
}

/**
 * A number field that can be cleared and retyped. What is typed stays as typed;
 * a figure inside the bounds applies at once, and leaving the field pulls
 * anything else back to the nearest bound.
 */
export function ProjectionField({ id, label, value, min, max = Infinity, step, hint, onChange }: ProjectionFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)

  const handleBlur = () => {
    if (draft !== null && draft.trim() !== '') onChange(Math.min(max, Math.max(min, Number(draft))))
    setDraft(null)
  }

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-muted-foreground mb-2">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        value={draft ?? value}
        onChange={(event) => {
          const typed = event.target.value
          setDraft(typed)
          const parsed = Number(typed)
          if (typed.trim() !== '' && parsed >= min && parsed <= max) onChange(parsed)
        }}
        onBlur={handleBlur}
        className="ledger-control min-h-11 w-full rounded-full border px-3 py-2.5 text-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-10"
        min={min}
        max={Number.isFinite(max) ? max : undefined}
        step={step}
      />
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  )
}

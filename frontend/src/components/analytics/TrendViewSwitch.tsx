export type TrendView = 'heatmap' | 'lines'

const VIEWS = [
  { value: 'heatmap', label: 'Heatmap' },
  { value: 'lines', label: 'Lines' },
] as const

interface TrendViewSwitchProps {
  readonly view: TrendView
  readonly onChange: (view: TrendView) => void
}

/** Heatmap or lines, for the two spending trend cards. */
export default function TrendViewSwitch({ view, onChange }: TrendViewSwitchProps) {
  return (
    <div role="group" aria-label="Show as" className="pill-group flex">
      {VIEWS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          aria-pressed={view === value}
          className="pill-option min-h-11 px-3 py-2 text-xs font-medium lg:pointer-fine:min-h-8 lg:pointer-fine:py-1"
        >
          {label}
        </button>
      ))}
    </div>
  )
}

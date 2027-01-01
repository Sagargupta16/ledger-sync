export interface ViewOption<T extends string> {
  readonly value: T
  readonly label: string
}

interface ViewSwitchProps<T extends string> {
  readonly options: readonly ViewOption<T>[]
  readonly value: T
  readonly onChange: (value: T) => void
  /** What the options choose between, for screen readers. */
  readonly label?: string
}

/** One card, several views of the same data: picks which one the card shows. */
export default function ViewSwitch<T extends string>({
  options,
  value,
  onChange,
  label = 'Show as',
}: ViewSwitchProps<T>) {
  return (
    <div role="group" aria-label={label} className="pill-group flex w-full min-w-0 sm:w-fit">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className="pill-option min-h-11 min-w-11 flex-auto touch-manipulation whitespace-nowrap px-2 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:flex-none sm:px-3 lg:pointer-fine:min-h-8 lg:pointer-fine:py-1"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

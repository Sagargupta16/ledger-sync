import PeriodStepper, { type PeriodOption } from './PeriodStepper'

interface PeriodListStepperProps {
  readonly noun: string
  /** Newest first. */
  readonly options: readonly PeriodOption[]
  readonly value: string
  readonly onSelect: (value: string) => void
  /** Two of these share a phone's width without their arrows. */
  readonly compact?: boolean
}

/** A stepper in a pill of its own, moving along a given list of periods. */
export default function PeriodListStepper({ noun, options, value, onSelect, compact }: PeriodListStepperProps) {
  const index = options.findIndex((option) => option.value === value)
  const step = (target: number) => {
    const option = index < 0 ? undefined : options[target]
    return option && (() => onSelect(option.value))
  }
  return (
    <div className="pill-group min-w-0">
      <PeriodStepper
        noun={noun}
        label={options[index]?.label ?? value}
        options={options}
        value={value}
        onSelect={onSelect}
        onPrevious={step(index + 1)}
        onNext={step(index - 1)}
        compact={compact}
      />
    </div>
  )
}

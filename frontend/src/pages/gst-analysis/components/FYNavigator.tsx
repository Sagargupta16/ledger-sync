import PeriodStepper from '@/components/shared/PeriodStepper'

interface Props {
  /** Newest first. */
  fiscalYears: string[]
  selectedFY: string
  onSelect: (fiscalYear: string) => void
}

export default function FYNavigator({ fiscalYears, selectedFY, onSelect }: Readonly<Props>) {
  const index = fiscalYears.indexOf(selectedFY)
  const stepTo = (next: string | undefined) => (next ? () => onSelect(next) : undefined)

  return (
    <div className="pill-group w-full text-foreground sm:w-fit">
      <PeriodStepper
        noun="fiscal year"
        label={selectedFY}
        value={selectedFY}
        options={fiscalYears.map((fy) => ({ value: fy, label: fy }))}
        onSelect={onSelect}
        onPrevious={stepTo(fiscalYears[index + 1])}
        onNext={stepTo(fiscalYears[index - 1])}
      />
    </div>
  )
}

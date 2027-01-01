import { ProjectionField } from './ProjectionField'

const MIN_PROJECTION_YEARS = 1
const MAX_PROJECTION_YEARS = 40

interface ProjectionParametersProps {
  sipInputValue: number
  expectedReturn: number
  projectionYears: number
  sipGrowthRate: number
  showAutoDetectedHint: boolean
  sipGrowthLabel: string
  onMonthlySIPChange: (value: number) => void
  onUserModifiedSIP: () => void
  onExpectedReturnChange: (value: number) => void
  onProjectionYearsChange: (value: number) => void
  onSipGrowthRateChange: (value: number) => void
  children?: React.ReactNode
}

export function ProjectionParameters(props: Readonly<ProjectionParametersProps>) {
  const {
    sipInputValue,
    expectedReturn,
    projectionYears,
    sipGrowthRate,
    showAutoDetectedHint,
    sipGrowthLabel,
    onMonthlySIPChange,
    onUserModifiedSIP,
    onExpectedReturnChange,
    onProjectionYearsChange,
    onSipGrowthRateChange,
    children,
  } = props

  return (
    <section
      className="ledger-panel p-panel"
      aria-labelledby="projection-parameters-title"
    >
      <h2 id="projection-parameters-title" className="mb-4 text-panel-title">
        Projection Parameters
      </h2>
      <div className="grid grid-cols-1 gap-tile sm:grid-cols-2 xl:grid-cols-4">
        <ProjectionField
          id="monthly-sip"
          label="Monthly SIP (₹)"
          value={sipInputValue}
          min={0}
          step="1000"
          hint={showAutoDetectedHint ? 'Auto-detected from last SIP' : undefined}
          onChange={(value) => {
            onMonthlySIPChange(value)
            onUserModifiedSIP()
          }}
        />
        <ProjectionField
          id="expected-return"
          label="Expected Return (% p.a.)"
          value={expectedReturn}
          min={0}
          max={50}
          step="0.5"
          onChange={onExpectedReturnChange}
        />
        <ProjectionField
          id="projection-years"
          label="Projection Period (Years)"
          value={projectionYears}
          min={MIN_PROJECTION_YEARS}
          max={MAX_PROJECTION_YEARS}
          onChange={onProjectionYearsChange}
        />
        <ProjectionField
          id="sip-growth"
          label="SIP Growth (% p.a.)"
          value={sipGrowthRate}
          min={0}
          max={20}
          step="1"
          hint={sipGrowthLabel}
          onChange={onSipGrowthRateChange}
        />
      </div>

      {children}
    </section>
  )
}

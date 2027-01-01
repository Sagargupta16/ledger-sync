import SplitFigure from '@/components/analytics/SplitFigure'
import { colors } from '@/constants/colors'
import { formatCurrency, formatCurrencyShort, formatPercent } from '@/lib/formatters'

interface ProjectionResultsProps {
  /** Starting balance plus every new SIP: what the returns are measured against. */
  invested: number
  value: number
  returns: number
  /** Today's fund balance, which the projection starts from. */
  startingBalance: number
  projectionYears: number
  activeMonthlySIP: number
}

const START = colors.app.blue
const NEW_SIPS = `color-mix(in srgb, ${START} 50%, transparent)`
const RETURNS = colors.app.green

export function ProjectionResults(props: Readonly<ProjectionResultsProps>) {
  const { invested, value, returns, startingBalance, projectionYears, activeMonthlySIP } = props

  const overallGainPercent = invested > 0 ? (returns / invested) * 100 : 0
  const newSips = invested - startingBalance

  return (
    <section className="ledger-panel p-panel" aria-labelledby="projection-result-title">
      <h2 id="projection-result-title" className="mb-4 text-panel-title text-foreground">What it could become</h2>
      <SplitFigure
        label="Projected value"
        value={formatCurrency(value)}
        note={`After ${projectionYears} ${projectionYears === 1 ? 'year' : 'years'}`}
        aside={{
          label: 'Starting balance + new SIPs',
          value: formatCurrency(invested),
          note: 'What the returns are measured against',
        }}
        parts={[
          { label: 'Balance today', value: startingBalance, fill: START },
          { label: 'New SIPs', value: newSips, fill: NEW_SIPS },
          { label: 'Projected returns', value: returns, fill: RETURNS },
        ]}
        barLabel={`Projected value: ${formatCurrency(startingBalance)} balance today, ${formatCurrency(newSips)} new SIPs and ${formatCurrency(returns)} returns`}
        legend={[
          { label: 'Balance today', value: formatCurrency(startingBalance), note: 'Where the projection starts', fill: START },
          {
            label: 'New SIPs',
            value: formatCurrency(newSips),
            note: `${projectionYears * 12} months @ ${formatCurrencyShort(activeMonthlySIP)}/mo`,
            fill: NEW_SIPS,
          },
          {
            label: 'Projected returns',
            value: formatCurrency(returns),
            note: `${formatPercent(overallGainPercent)} overall gain`,
            fill: RETURNS,
          },
        ]}
      />
    </section>
  )
}

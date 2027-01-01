import { colors } from '@/constants/colors'
import { formatCurrency } from '@/lib/formatters'
import type { ProjectionResult } from '@/lib/instrumentCalculators'

import SplitFigure from './SplitFigure'

interface InstrumentResultProps {
  readonly result: ProjectionResult
  /** Balance the projection starts from; it counts inside the contributed total. */
  readonly balance: number
  readonly years: number
  /** The instrument's own figure: its rate, or what goes in each month. */
  readonly aside: { readonly label: string; readonly value: string; readonly note?: string }
  /** What the growth is called: interest at a set rate, or returns from the market. */
  readonly gainLabel?: string
}

/** An instrument's maturity value, split into what was put in and what it earned. */
export default function InstrumentResult({ result, balance, years, aside, gainLabel = 'Interest earned' }: InstrumentResultProps) {
  const contributed = formatCurrency(result.totalContributed)
  const gain = formatCurrency(result.totalReturns)
  return (
    <div className="border-b border-border pb-4">
      <SplitFigure
        label="Maturity value"
        value={formatCurrency(result.projectedValue)}
        note={`After ${years} ${years === 1 ? 'year' : 'years'}`}
        aside={aside}
        parts={[
          { label: 'Total contributed', value: result.totalContributed, fill: colors.app.blue },
          { label: gainLabel, value: result.totalReturns, fill: colors.app.green },
        ]}
        barLabel={`Maturity value: ${contributed} contributed and ${gain} ${gainLabel.toLowerCase()}`}
        legend={[
          {
            label: 'Total contributed',
            value: contributed,
            note: balance > 0 ? `Includes ${formatCurrency(balance)} balance today` : undefined,
            fill: colors.app.blue,
          },
          { label: gainLabel, value: gain, fill: colors.app.green },
        ]}
      />
    </div>
  )
}

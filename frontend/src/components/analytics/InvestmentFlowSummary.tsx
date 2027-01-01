import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { ROUTES } from '@/constants'
import { colors } from '@/constants/colors'
import { formatCurrency } from '@/lib/formatters'
import type { summarizeInvestmentTransfers } from '@/lib/finance/investmentFlows'

import SplitFigure from './SplitFigure'

interface Props {
  flows: ReturnType<typeof summarizeInvestmentTransfers>
  hasMappings: boolean
}

const KEPT = colors.financial.investment
const TAKEN_OUT = `color-mix(in srgb, ${KEPT} 24%, transparent)`

/** Renders the shared transfer model; internal moves never become contributions. */
export default function InvestmentFlowSummary({ flows, hasMappings }: Readonly<Props>) {
  if (!hasMappings) return null

  const { contributions, withdrawals, netContributions, internalTransfers } = flows
  // More taken out than put in: the bar is what came out, and red is the part past the contributions.
  const overdrawn = netContributions < 0
  const parts = overdrawn
    ? [
      { label: 'Withdrawn from contributions', value: contributions, fill: TAKEN_OUT },
      { label: 'Withdrawn beyond contributions', value: -netContributions, fill: colors.app.red },
    ]
    : [
      { label: 'Net contributed', value: netContributions, fill: KEPT },
      { label: 'Withdrawn', value: withdrawals, fill: TAKEN_OUT },
    ]

  return (
    <section aria-label="Investment funding" className="ledger-panel p-panel">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-panel-title text-foreground">Where your savings went</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Transfers across your configured investment accounts in the selected period.
          </p>
        </div>
        <Link
          to={ROUTES.INVESTMENT_ANALYTICS}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full text-xs font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          Explore investments <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      <SplitFigure
        label="Net contributed"
        value={formatCurrency(netContributions)}
        note={overdrawn ? 'Contributions less withdrawals' : 'Contributions less withdrawals, the solid part of the bar'}
        parts={parts}
        barLabel={overdrawn
          ? `${formatCurrency(withdrawals)} withdrawn against ${formatCurrency(contributions)} contributed`
          : `${formatCurrency(contributions)} contributed, of which ${formatCurrency(withdrawals)} was withdrawn`}
        legend={[
          {
            label: 'Contributed',
            value: formatCurrency(contributions),
            note: overdrawn ? 'The faded part' : 'The whole bar',
          },
          {
            label: 'Withdrawn',
            value: formatCurrency(withdrawals),
            note: overdrawn ? 'The whole bar; red is past what went in' : 'The faded part',
            fill: overdrawn ? colors.app.red : TAKEN_OUT,
          },
          {
            label: 'Moved between investments',
            value: formatCurrency(internalTransfers),
            note: 'Not new funding, so not in the bar',
          },
        ]}
      />
    </section>
  )
}

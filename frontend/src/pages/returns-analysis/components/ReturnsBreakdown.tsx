import { Money } from '@/components/ui'
import { CHART_COLORS, SEMANTIC_COLORS } from '@/constants'
import { useIsMobile } from '@/hooks/useIsMobile'
import { usePaletteSnapshot } from '@/hooks/usePaletteSnapshot'
import { formatCurrency } from '@/lib/formatters'
import { tickFormatter } from '@/pages/ai-canvas/chartFormat'
import WaterfallChart from '@/pages/ai-canvas/components/WaterfallChart'

import { returnsWaterfall } from '../returnsWaterfall'

interface ReturnsBreakdownProps {
  readonly investmentProfit: number
  readonly dividendIncome: number
  readonly interestIncome: number
  readonly investmentLoss: number
  readonly brokerFees: number
  readonly totalIncome: number
  readonly totalExpenses: number
  readonly netProfitLoss: number
}

const ticks = tickFormatter('currency')

/** How profit, dividends and interest build up and losses and fees take away, down to the net. */
export default function ReturnsBreakdown(props: ReturnsBreakdownProps) {
  const isMobile = useIsMobile()
  const palette = usePaletteSnapshot(CHART_COLORS)
  const semantic = usePaletteSnapshot(SEMANTIC_COLORS)
  const { totalIncome, totalExpenses, netProfitLoss } = props
  const groups = [
    {
      total: 'Total income',
      amount: totalIncome,
      tone: 'text-app-green',
      rows: [
        ['Investment Profit', props.investmentProfit],
        ['Dividend Income', props.dividendIncome],
        ['Interest Income', props.interestIncome],
      ],
    },
    {
      total: 'Total costs and losses',
      amount: totalExpenses,
      tone: 'text-app-red',
      rows: [
        ['Investment Loss', props.investmentLoss],
        ['Broker Fees', props.brokerFees],
      ],
    },
  ] as const

  return (
    <section className="ledger-panel p-panel" aria-labelledby="returns-breakdown-title">
      <h2 id="returns-breakdown-title" className="text-panel-title text-foreground">Detailed Breakdown</h2>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">What added to your result, what took away, and what was left.</p>
      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <WaterfallChart
          spec={returnsWaterfall(props, isMobile)}
          colors={palette}
          palette={palette}
          semantic={semantic}
          format={formatCurrency}
          ticks={ticks}
          ariaLabel="Waterfall of realised income, costs and losses down to the net result"
        />
        <dl className="flex flex-col justify-between gap-3 text-sm">
          {groups.map((group) => (
            <div key={group.total} className="space-y-2 border-b border-border pb-3">
              {group.rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3">
                  <dt className="min-w-0 text-muted-foreground">{label}</dt>
                  <dd><Money value={value} /></dd>
                </div>
              ))}
              <div className="flex justify-between gap-3">
                <dt className="min-w-0 font-semibold text-foreground">{group.total}</dt>
                <dd><Money value={group.amount} bold className={group.tone} /></dd>
              </div>
            </div>
          ))}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <dt className="font-semibold text-foreground">Net Profit/Loss</dt>
            <dd className={`ledger-figure text-xl font-semibold ${netProfitLoss >= 0 ? 'text-app-green' : 'text-app-red'}`}>
              {netProfitLoss >= 0 ? '+' : ''}
              {formatCurrency(netProfitLoss)}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

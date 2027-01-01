import { motion } from 'motion/react'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { taxOverviewMetrics } from '@/lib/finance/payrollPlanning'
import { ProgressBar } from '@/components/shared'
import { colors } from '@/constants/colors'

interface TaxSummaryGridProps {
  yearLabel: string
  totalIncome: number
  metrics: ReturnType<typeof taxOverviewMetrics>
}

export default function TaxSummaryGrid({
  yearLabel,
  totalIncome,
  metrics,
}: Readonly<TaxSummaryGridProps>) {
  const { netSavings, savingsRate } = metrics

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="ledger-panel overflow-hidden"
    >
      <div className="border-b border-[var(--hairline-1)] p-4 sm:px-5">
        <h3 className="text-panel-title text-foreground">Tax summary for {yearLabel}</h3>
      </div>
      <div className="p-panel">
        <p className="text-sm text-muted-foreground mb-2">Net Savings</p>
        <p className="ledger-figure text-xl font-semibold text-app-purple">{formatCurrency(netSavings)}</p>
        {/* Savings rate = kept / earned. Bands echo the common 20% / 30%
            personal-finance guideposts so the bar reads as good/great. */}
        <ProgressBar
          value={savingsRate}
          max={100}
          target={20}
          color={colors.app.purple}
          bands={[
            { upTo: 20, color: 'color-mix(in srgb, var(--mark-red) 10%, transparent)' },
            { upTo: 30, color: 'color-mix(in srgb, var(--mark-orange) 10%, transparent)' },
            { upTo: 100, color: 'color-mix(in srgb, var(--mark-green) 10%, transparent)' },
          ]}
          ariaLabel={`Savings rate ${formatPercent(savingsRate)} of total income`}
          className="mt-3"
        />
        <p className="text-overline text-text-tertiary mt-2">
          {formatPercent(savingsRate)} of {formatCurrency(totalIncome)} income kept
        </p>
      </div>
    </motion.div>
  )
}

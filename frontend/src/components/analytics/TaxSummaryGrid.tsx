import { motion } from 'motion/react'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import type { taxOverviewMetrics } from '@/lib/finance/payrollPlanning'
import { ProgressBar } from '@/components/shared'
import { colors } from '@/constants/colors'

interface TaxSummaryGridProps {
  yearLabel: string
  grossTaxableIncome: number
  totalTax: number
  totalIncome: number
  metrics: ReturnType<typeof taxOverviewMetrics>
  isProjecting?: boolean
}

export default function TaxSummaryGrid({
  yearLabel,
  grossTaxableIncome,
  totalTax,
  totalIncome,
  metrics,
  isProjecting = false,
}: Readonly<TaxSummaryGridProps>) {
  const { effectiveTaxRate, netSavings, savingsRate } = metrics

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
      <div className={`grid grid-cols-1 ${isProjecting ? '' : 'sm:grid-cols-2'}`}>
        <div className="p-panel">
          <p className="text-sm text-muted-foreground mb-2">Effective Tax Rate</p>
          <p className="ledger-figure text-xl font-semibold text-primary">{formatPercent(effectiveTaxRate)}</p>
          {/* Qualitative bands frame whether the rate is light/moderate/heavy
              against the new-regime ceiling (~30% slab + cess). The fill shows
              where this FY lands; the tick marks the 30% top-slab threshold. */}
          <ProgressBar
            value={effectiveTaxRate}
            max={35}
            target={30}
            color={colors.app.orange}
            bands={[
              { upTo: (15 / 35) * 100, color: 'color-mix(in srgb, var(--color-app-green) 10%, transparent)' },
              { upTo: (25 / 35) * 100, color: 'color-mix(in srgb, var(--color-app-orange) 10%, transparent)' },
              { upTo: 100, color: 'color-mix(in srgb, var(--color-app-red) 10%, transparent)' },
            ]}
            ariaLabel={`Effective tax rate ${formatPercent(effectiveTaxRate)} of gross taxable income`}
            className="mt-3"
          />
          {/* Six sevenths of the 0 to 35 track is the 30% tick, where the first cell ends. */}
          <div aria-hidden="true" className="mt-1 grid grid-cols-[6fr_1fr] text-caption tabular-nums text-muted-foreground">
            <span className="flex justify-between"><span>0%</span><span>30% top slab</span></span>
            <span className="text-right">35%</span>
          </div>
          <p className="text-overline text-text-tertiary mt-2">
            {formatCurrency(totalTax)} on {formatCurrency(grossTaxableIncome)} gross
          </p>
        </div>
        {!isProjecting && (
          <div className="border-t border-[var(--hairline-1)] p-panel sm:border-t-0 sm:border-l">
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
                { upTo: 20, color: 'color-mix(in srgb, var(--color-app-red) 10%, transparent)' },
                { upTo: 30, color: 'color-mix(in srgb, var(--color-app-orange) 10%, transparent)' },
                { upTo: 100, color: 'color-mix(in srgb, var(--color-app-green) 10%, transparent)' },
              ]}
              ariaLabel={`Savings rate ${formatPercent(savingsRate)} of total income`}
              className="mt-3"
            />
            <p className="text-overline text-text-tertiary mt-2">
              {formatPercent(savingsRate)} of {formatCurrency(totalIncome)} income kept
            </p>
          </div>
        )}
      </div>
    </motion.div>
  )
}

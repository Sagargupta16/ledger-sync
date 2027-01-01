import { motion } from 'motion/react'

import { CategoryAxis, ValueAxis } from '@/components/charts/Axis'
import Bars from '@/components/charts/Bars'
import CartesianChart, { type SeriesSpec } from '@/components/charts/CartesianChart'
import CartesianTooltip, { type TooltipSeries } from '@/components/charts/CartesianTooltip'
import Grid from '@/components/charts/Grid'
import ChartEmptyState from '@/components/shared/ChartEmptyState'
import { BAR_RADIUS } from '@/components/ui'
import ChartSeriesLegend from '@/components/ui/ChartSeriesLegend'
import { chartDataTable } from '@/components/ui/chartDataTable'
import { useIsMobile } from '@/hooks/useIsMobile'
import { formatCurrency } from '@/lib/formatters'
import { parseFYStartYear } from '@/lib/taxCalculator'
import { colors } from '@/constants/colors'

import { buildYearlyTaxData } from '../taxPlanningUtils'
import type { TaxPlanningModel } from '../useTaxPlanning'
import { shortFyLabel } from './taxChartLayout'

interface Props {
  planning: TaxPlanningModel
}

/** Recorded-income tax at the base of each year's stack, the remaining projection on top. */
const TAX_STACK = ['paidTax', 'projectedBar'] as const
const SERIES: readonly SeriesSpec[] = [
  { key: 'paidTax', stackId: 'tax' },
  { key: 'projectedBar', stackId: 'tax' },
]
const TOOLTIP_SERIES: readonly TooltipSeries[] = [
  { key: 'paidTax', label: 'Tax on recorded income', color: colors.app.red },
  { key: 'projected', label: 'Projected Tax', color: colors.app.orange },
  { key: 'cumulative', label: 'Cumulative', color: colors.app.blue },
]
const BAR_SIZE = 48
const MARGIN = { top: 16, right: 8 }
/** A projected part under this share of the tallest year is a sliver of a few pixels, so the bar leaves it to the tooltip and the table. */
const MIN_PROJECTED_SHARE = 0.02
const fyLabel = (fy: string) => fy

export default function TaxYearChart({ planning }: Readonly<Props>) {
  const isMobile = useIsMobile()

  if (planning.fyList.length === 0) return null

  const allYears = buildYearlyTaxData(
    planning.fyList,
    planning.transactionsByFY,
    planning.multiYearProjections,
    planning.currentFYLabel,
    planning.regimeOverride,
    planning.preferredRegime,
    planning.salaryIsNetOfTds,
  )
  const firstYear = allYears.findIndex((row) =>
    row.paidTax !== 0 || row.projected !== 0
    || (planning.transactionsByFY[row.fy]?.taxableIncome ?? 0) !== 0
    || planning.multiYearProjections.some((p) => p.grossTaxable > 0 && parseFYStartYear(p.fy) === parseFYStartYear(row.fy)))
  const yearlyTaxData = firstYear < 0 ? [] : allYears.slice(firstYear)
  const hasTaxData = yearlyTaxData.some((row) => row.paidTax !== 0 || row.projected !== 0)
  const tallestYear = Math.max(0, ...yearlyTaxData.map((row) => row.paidTax + row.projected))
  const chartRows = yearlyTaxData.map((row) => ({
    ...row,
    projectedBar: row.projected < tallestYear * MIN_PROJECTED_SHARE ? 0 : row.projected,
  }))
  const latestYear = yearlyTaxData.at(-1)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.12, duration: 0.2 }}
      className="ledger-panel relative min-w-0 p-panel"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h3 className="text-panel-title">Tax per year</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Tax on recorded income and what is still projected
          </p>
        </div>
        {hasTaxData && latestYear && (
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Cumulative through {latestYear.fy}</p>
            <p className="mt-1.5 break-words text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(latestYear.cumulative)}
            </p>
          </div>
        )}
      </div>

      {hasTaxData && (
        <ChartSeriesLegend
          items={[
            { key: 'paid', label: 'Recorded-income estimate', color: colors.app.red },
            { key: 'projected', label: 'Projected', color: colors.app.orange },
          ]}
          caption={`${yearlyTaxData.length} fiscal ${yearlyTaxData.length === 1 ? 'year' : 'years'}`}
        />
      )}
      {!hasTaxData ? (
        <ChartEmptyState height={280} message="No tax liability found across years" />
      ) : (
        <CartesianChart
          data={chartRows}
          categoryKey="fy"
          categoryKind="band"
          series={SERIES}
          margin={MARGIN}
          bandPadding={0.28}
          height={340}
          mobileHeight={270}
          ariaLabel="Tax per fiscal year, recorded-income estimates and projections"
          // A past year has no projected tax and a future one no recorded tax: zero rows stay out.
          tooltip={<CartesianTooltip series={TOOLTIP_SERIES} formatLabel={fyLabel} hideZero />}
        >
          <Grid />
          <ValueAxis />
          <CategoryAxis tickFormatter={isMobile ? shortFyLabel : fyLabel} />
          <Bars
            dataKey="paidTax"
            color={colors.app.red}
            fillOpacity={0.9}
            radius={BAR_RADIUS[0]}
            stackKeys={TAX_STACK}
            barSize={BAR_SIZE}
          />
          <Bars
            dataKey="projectedBar"
            color={colors.app.orange}
            fillOpacity={0.35}
            stroke={colors.app.orange}
            strokeDasharray="3 3"
            radius={BAR_RADIUS[0]}
            stackKeys={TAX_STACK}
            barSize={BAR_SIZE}
          />
        </CartesianChart>
      )}
      {hasTaxData && chartDataTable(
        yearlyTaxData,
        [
          { header: 'Fiscal year', rowHeader: true, value: (row) => row.fy },
          { header: 'Tax on recorded income', value: (row) => formatCurrency(row.paidTax) },
          { header: 'Projected tax', value: (row) => formatCurrency(row.projected) },
          { header: 'Cumulative tax', value: (row) => formatCurrency(row.cumulative) },
        ],
        'Tax per fiscal year: exact amounts',
        (row) => row.fy,
      )}
    </motion.div>
  )
}

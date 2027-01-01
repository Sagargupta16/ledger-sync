import { useMemo } from 'react'
import { motion } from 'motion/react'

import StandardBarChart from '@/components/analytics/StandardBarChart'
import { soFarHeading } from '@/components/analytics/standardBarChartParts'
import ChartEmptyState from '@/components/shared/ChartEmptyState'
import ChartSeriesLegend from '@/components/ui/ChartSeriesLegend'
import { fadeUpItem } from '@/constants/animations'
import { rawColors } from '@/constants/colors'
import { useIsMobile } from '@/hooks/useIsMobile'
import { usePaletteSnapshot } from '@/hooks/usePaletteSnapshot'
import { formatChartDate } from '@/lib/chartDateLabels'
import { capSeriesToToday, getTodayKey } from '@/lib/dateUtils'
import { formatCurrency } from '@/lib/formatters'
import type { GSTSlabBreakdown, GSTSummary } from '@/lib/gstCalculator'

import GSTRateMix from './GSTRateMix'

interface Props {
  data: GSTSummary
  taxableSlabs: GSTSlabBreakdown[]
}

export default function GSTCharts({ data, taxableSlabs }: Readonly<Props>) {
  const isMobile = useIsMobile()
  // A theme-scoped copy: a toggle re-renders the bars, swatch and tooltip in the new palette.
  const app = usePaletteSnapshot(rawColors.app)
  // Future-dated rows (scheduled bills) would otherwise draw months that have not happened yet.
  const monthly = useMemo(() => capSeriesToToday(data.monthlyTrend, 'month'), [data.monthlyTrend])
  const latestMonth = monthly.at(-1)
  // Spending is read up to today, so this month's bar is a part of a month.
  const currentMonth = getTodayKey().slice(0, 7)
  const bars = useMemo(
    () => [{ key: 'gstAmount', label: 'Estimated GST', color: app.indigo, fillOpacity: 0.85, barSize: 32 }],
    [app.indigo],
  )

  return (
    <div className="grid min-w-0 grid-cols-1 gap-tile xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <GSTRateMix totalGST={data.totalGST} taxableSlabs={taxableSlabs} />

      <motion.div variants={fadeUpItem} className="ledger-panel relative min-w-0 p-panel">
        <div className="mb-4">
          <h3 className="text-panel-title text-foreground">Monthly estimated GST</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Month-by-month indirect tax estimate
          </p>
        </div>
        {latestMonth && (
          <ChartSeriesLegend
            items={[{ key: 'gst', label: 'Estimated GST', color: app.indigo, value: formatCurrency(latestMonth.gstAmount) }]}
            caption={`Latest: ${soFarHeading(latestMonth.month, currentMonth, formatChartDate)}`}
          />
        )}
        {monthly.length <= 1 ? (
          <ChartEmptyState
            height={isMobile ? 270 : 320}
            message="Need at least two months of spending to show a trend"
          />
        ) : (
          // Bars grow out of the zero line in sequence when the panel scrolls into view;
          // a month below zero (refunds) gets the axis's zero rule.
          <StandardBarChart
            data={monthly}
            dataKey="month"
            rowHeaderLabel="Month"
            bars={bars}
            height={270}
            ariaLabel="Estimated GST paid each month across the selected fiscal year"
            soFarCategory={currentMonth}
          />
        )}
      </motion.div>
    </div>
  )
}

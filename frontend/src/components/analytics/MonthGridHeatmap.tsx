import Heatmap from '@/components/charts/Heatmap'
import ChartEmptyState from '@/components/shared/ChartEmptyState'
import ProgressBar from '@/components/shared/ProgressBar'
import { Money } from '@/components/ui'
import { colors } from '@/constants/colors'
import { formatChartPeriod } from '@/lib/chartDateLabels'

import type { MonthGrid } from './categoryTrendModel'

interface MonthGridHeatmapProps {
  readonly grid: MonthGrid
  /** What one row is, for the table a screen reader gets. */
  readonly rowNoun: string
  readonly ariaLabel: string
  readonly emptyMessage?: string
}

/**
 * The spending month grid as a heatmap; the year shows on the first month and on each
 * January. One month has nothing to compare along a row, so its amounts become bars.
 */
export default function MonthGridHeatmap({ grid, rowNoun, ariaLabel, emptyMessage = 'No data available' }: MonthGridHeatmapProps) {
  if (grid.rows.length === 0) return <ChartEmptyState message={emptyMessage} height={240} />
  if (grid.months.length === 1) {
    const largest = grid.rows[0].total
    return (
      <div>
        <p className="mb-2 text-xs text-muted-foreground">{formatChartPeriod(grid.months[0])}, largest first</p>
        <ul aria-label={ariaLabel} className="space-y-3">
          {grid.rows.map((row) => (
            <li key={row.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 text-xs sm:grid-cols-[9.5rem_minmax(0,1fr)_6.5rem]">
              <span className="font-medium text-foreground">{row.name}</span>
              <ProgressBar value={row.total} max={largest} color={colors.app.blue} className="order-last col-span-full sm:order-none sm:col-span-1" />
              <Money value={row.total} className="text-xs" />
            </li>
          ))}
        </ul>
      </div>
    )
  }
  const columns = grid.months.map((month, index) => {
    const name = formatChartPeriod(month)
    const [label, year] = name.split(' ')
    return { key: month, name, label, sublabel: index === 0 || month.endsWith('-01') ? year : undefined }
  })
  return <Heatmap columns={columns} rows={grid.rows} rowNoun={rowNoun} ariaLabel={ariaLabel} />
}

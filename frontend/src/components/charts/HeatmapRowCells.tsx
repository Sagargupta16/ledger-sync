import { motion } from 'motion/react'

import Money from '@/components/ui/Money'
import { formatCurrency, formatCurrencyShort } from '@/lib/formatters'

import { chartTransition, staggerDelay } from './chartMotion'
import { cellPaint, type HeatmapColumn, type HeatmapRow } from './heatmapModel'

interface HeatmapRowCellsProps {
  readonly row: HeatmapRow
  readonly columns: readonly HeatmapColumn[]
  readonly index: number
  readonly count: number
  readonly template: string
  readonly isMobile: boolean
  readonly showValues: boolean
  /** Column being read in this row, or null. */
  readonly activeColumn: number | null
  readonly shown: boolean
  readonly animate: boolean
}

/** One heatmap row: name, cells and total on one line; on a phone the name and total sit above the cells. */
export default function HeatmapRowCells({
  row, columns, index, count, template, isMobile, showValues, activeColumn, shown, animate,
}: HeatmapRowCellsProps) {
  const peak = Math.max(...row.values, 0)
  const reading = activeColumn === null
    ? null
    : { month: columns[activeColumn].name, amount: formatCurrency(row.values[activeColumn]) }
  return (
    <motion.div
      className="grid items-center gap-1"
      style={{ gridTemplateColumns: template }}
      initial={false}
      animate={{ opacity: shown ? 1 : 0 }}
      transition={chartTransition('update', animate, staggerDelay(index, count))}
    >
      {isMobile ? (
        <div className="sticky left-0 col-span-full flex w-[100cqw] items-baseline justify-between gap-3 pt-2 text-xs">
          <span className="min-w-0 truncate font-medium text-foreground">{row.name}</span>
          {reading
            ? <span className="shrink-0 font-medium tabular-nums text-app-blue">{reading.month}: {reading.amount}</span>
            : <Money value={row.total} className="text-xs" />}
        </div>
      ) : (
        <span className="sticky left-0 z-10 flex h-full items-center bg-[var(--color-surface-1)] pr-2 shadow-[-4px_0_0_var(--color-surface-1)] text-xs font-medium leading-4 text-foreground">
          {row.name}
        </span>
      )}
      {row.values.map((value, column) => (
        <span
          key={columns[column].key}
          data-row={index}
          data-column={column}
          title={isMobile ? undefined : `${row.name}, ${columns[column].name}: ${formatCurrency(value)}`}
          className={`flex h-7 items-center justify-center rounded-md text-[10px] font-medium tabular-nums sm:h-8 ${activeColumn === column ? 'ring-2 ring-foreground' : ''}`}
          style={cellPaint(peak > 0 ? value / peak : 0)}
        >
          {showValues && value !== 0 && formatCurrencyShort(value)}
        </span>
      ))}
      {!isMobile && (
        <span className="sticky right-0 z-10 flex h-full items-center justify-end bg-[var(--color-surface-1)] pl-2">
          {/* The amount being pointed at, in the same row: a tall grid's footer is off screen. */}
          {reading ? (
            <span className="text-right text-[10px] leading-3 tabular-nums text-app-blue">
              {reading.month}
              <span className="block text-xs font-semibold">{reading.amount}</span>
            </span>
          ) : <Money value={row.total} className="text-xs" />}
        </span>
      )}
    </motion.div>
  )
}

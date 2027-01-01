/**
 * Rows by columns, each cell shaded against the highest value of its own row, so one
 * huge row does not wash out the rest. More columns than fit scroll inside the chart,
 * which opens on the latest one; names and totals stay in place.
 */

import { useLayoutEffect, useRef, useState, type SyntheticEvent } from 'react'
import { useInView } from 'motion/react'

import { chartDataTable } from '@/components/ui/chartDataTable'
import { useCurrencyKey } from '@/hooks/useCurrencyKey'
import { useIsMobile } from '@/hooks/useIsMobile'
import { formatCurrency } from '@/lib/formatters'
import { useMotionStore } from '@/store/motionStore'

import { cellPaint, type HeatmapColumn, type HeatmapRow } from './heatmapModel'
import HeatmapRowCells from './HeatmapRowCells'
import { usePrinting } from './usePrinting'

interface HeatmapProps {
  readonly columns: readonly HeatmapColumn[]
  readonly rows: readonly HeatmapRow[]
  /** What one row is, such as "Category": heads the table a screen reader gets. */
  readonly rowNoun: string
  readonly ariaLabel: string
}

const HAS_OBSERVER = typeof IntersectionObserver !== 'undefined'
const NO_ELEMENT = { current: null }
/** Up to this many columns leave room for each cell's own amount. */
const VALUES_UP_TO = 14
const SCALE_STEPS = [0.1, 0.3, 0.5, 0.75, 1]

function gridTemplate(columns: number, isMobile: boolean, showValues: boolean): string {
  if (isMobile) return `repeat(${columns}, minmax(1.5rem, 1fr))`
  return `9.5rem repeat(${columns}, minmax(${showValues ? 3 : 1.75}rem, 1fr)) 6.5rem`
}

export default function Heatmap({ columns, rows, rowNoun, ariaLabel }: HeatmapProps) {
  useCurrencyKey() // re-renders the amounts when the display currency changes
  const scroller = useRef<HTMLDivElement>(null)
  const isMobile = useIsMobile()
  const animate = useMotionStore((state) => state.mode !== 'reduced')
  const printing = usePrinting()
  const inView = useInView(HAS_OBSERVER ? scroller : NO_ELEMENT, { once: true, amount: 0.15 })
  const [active, setActive] = useState<{ row: number; column: number } | null>(null)

  const showValues = !isMobile && columns.length <= VALUES_UP_TO
  const template = gridTemplate(columns.length, isMobile, showValues)
  const shown = !animate || printing || inView || !HAS_OBSERVER

  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [columns.length, isMobile])

  const read = (event: SyntheticEvent) => {
    const { row, column } = (event.target as HTMLElement).dataset
    setActive(row !== undefined && column !== undefined ? { row: Number(row), column: Number(column) } : null)
  }
  const activeRow = active ? rows[active.row] : undefined
  const activeColumn = active ? columns[active.column] : undefined

  return (
    <div className="min-w-0">
      <div
        ref={scroller}
        role="img"
        aria-label={ariaLabel}
        onPointerOver={read}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') setActive(null) }}
        className="overflow-x-auto overscroll-x-contain p-0.5 [container-type:inline-size]"
      >
        <div className="w-full min-w-max space-y-1">
          <div className="grid gap-1 text-center text-[10px] leading-3 text-muted-foreground" style={{ gridTemplateColumns: template }}>
            {!isMobile && <span className="sticky left-0 z-10 bg-[var(--color-surface-1)] shadow-[-4px_0_0_var(--color-surface-1)]" />}
            {columns.map((column) => (
              <span key={column.key} className="flex flex-col justify-end whitespace-nowrap">
                {column.sublabel && <span className="font-semibold text-foreground">{column.sublabel}</span>}
                {column.label}
              </span>
            ))}
            {!isMobile && <span className="sticky right-0 z-10 flex items-end justify-end bg-[var(--color-surface-1)] pl-2">Total</span>}
          </div>
          {rows.map((row, index) => (
            <HeatmapRowCells
              key={row.name}
              row={row}
              columns={columns}
              index={index}
              count={rows.length}
              template={template}
              isMobile={isMobile}
              showValues={showValues}
              activeColumn={active?.row === index && activeColumn ? active.column : null}
              shown={shown}
              animate={animate && !printing}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <p>
          {!isMobile && activeRow && activeColumn
            ? <span className="font-medium tabular-nums text-foreground">{activeRow.name}, {activeColumn.name}: {formatCurrency(activeRow.values[active!.column])}</span>
            : `Each row is shaded against its own highest month. ${isMobile ? 'Tap a month for its amount. The figure at the right is the total for the whole period.' : 'Point at a month for its amount.'}`}
        </p>
        <span className="flex items-center gap-1" aria-hidden="true">
          Less
          {SCALE_STEPS.map((step) => <span key={step} className="size-3 rounded-full" style={cellPaint(step)} />)}
          More
        </span>
      </div>
      {chartDataTable(
        rows,
        [
          { header: rowNoun, rowHeader: true, value: (row) => row.name },
          ...columns.map((column, index) => ({ header: column.name, value: (row: HeatmapRow) => formatCurrency(row.values[index]) })),
          { header: 'Total', value: (row) => formatCurrency(row.total) },
        ],
        ariaLabel,
        (row) => row.name,
      )}
    </div>
  )
}

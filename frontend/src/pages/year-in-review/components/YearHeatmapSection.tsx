import { useLayoutEffect, useRef } from 'react'

import { motion } from 'motion/react'

import { weekCount } from '../heatmapUtils'
import { DAYS, MONTHS_SHORT } from '../types'
import type { useYearInReview } from '../useYearInReview'

import HeatmapDayDetail from './HeatmapDayDetail'
import HeatmapLegend from './HeatmapLegend'
import HeatmapWeeks from './HeatmapWeeks'
import MobileMonthlySummary from './MobileMonthlySummary'
import { useHeatmapControls } from './useHeatmapControls'
import { useHeatmapMotion } from './useHeatmapMotion'

type YearReviewState = ReturnType<typeof useYearInReview>

interface YearHeatmapSectionProps {
  readonly review: YearReviewState
}

/** Widest a week column grows. */
const MAX_WEEK_PX = 32

const MODE_LABELS = {
  expense: 'Spending',
  income: 'Income',
  net: 'Savings',
} as const

/**
 * Scrolls a grid wider than its box so the newest day that has happened sits
 * at the right edge: this week in the current year, December in a past one.
 */
function scrollToNewestWeek(scroller: HTMLElement | null) {
  if (!scroller) return
  const days = scroller.querySelectorAll('button[data-cell-date]:not(:disabled)')
  // The week column, not the cell: a cell waiting to wave in is scaled down.
  const column = days[days.length - 1]?.parentElement
  if (!column) return
  scroller.scrollLeft += column.getBoundingClientRect().right - scroller.getBoundingClientRect().right
}

export default function YearHeatmapSection({
  review,
}: YearHeatmapSectionProps) {
  const modeLabel = MODE_LABELS[review.mode]
  const scrollerRef = useRef<HTMLDivElement>(null)
  const timing = useHeatmapMotion(scrollerRef)
  const controls = useHeatmapControls(review)
  const { selectedMonth } = controls
  const weeks = weekCount(review.grid)
  // Every period opens on its newest week, the way a phone shows the grid.
  const periodStart = review.grid[0]?.date
  useLayoutEffect(() => scrollToNewestWeek(scrollerRef.current), [periodStart])
  const monthlyDetail =
    selectedMonth == null
      ? null
      : {
        label: MONTHS_SHORT[selectedMonth],
        expense: review.stats.monthlyExpense[selectedMonth] ?? 0,
        income: review.stats.monthlyIncome[selectedMonth] ?? 0,
        net: review.stats.monthlyNet[selectedMonth] ?? 0,
      }

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="ledger-panel min-w-0 p-panel"
    >
      <div className="mb-3 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <h2 className="flex items-center gap-2 text-panel-title">
          <span>
            {modeLabel} Heatmap, {review.periodLabel}
          </span>
        </h2>
        {/* Phones get month tiles, not the grid (its cells are far below a 44px target), so the legend stays a key there. */}
        <div className="lg:hidden">
          <HeatmapLegend mode={review.mode} />
        </div>
        <div className="hidden lg:block">
          <HeatmapLegend
            mode={review.mode}
            highlightKey={controls.highlightKey}
            onToggle={controls.toggleHighlight}
          />
        </div>
      </div>
      <p className="mb-4 hidden text-sm text-muted-foreground lg:block">
        Each square is one day. Focus a day and use the arrow keys to explore its figures, or press
        a legend swatch to highlight one level.
      </p>
      <p className="mb-4 text-sm text-muted-foreground lg:hidden">
        Select a month to see its spending, income, and net cash flow.
      </p>

      <div className="hidden lg:block">
        <div ref={scrollerRef} className="overflow-x-auto pr-1 pb-1">
          {/* The week columns share the width; the cap keeps a short period from drawing huge squares. */}
          <div
            className="grid min-w-[820px] grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1"
            style={{ maxWidth: `max(820px, ${weeks * MAX_WEEK_PX}px)` }}
          >
            <div className="relative col-start-2 h-4">
              {review.monthLabels.map((label) => (
                <span
                  key={`${label.month}-${label.weekIndex}`}
                  className="absolute whitespace-nowrap text-xs text-text-tertiary"
                  style={{ left: `${(label.weekIndex / weeks) * 100}%` }}
                >
                  {label.month}
                </span>
              ))}
            </div>

            <div className="flex flex-col gap-0.5">
              {DAYS.map((day, index) => (
                <div key={day} className="flex flex-1 items-center text-caption leading-none text-text-tertiary">
                  {index % 2 === 1 ? day : ''}
                </div>
              ))}
            </div>

            <section
              className="flex gap-0.5"
              data-heatmap-grid
              aria-label={`${modeLabel} heatmap grid. Use arrow keys to move between days, Enter to select one and Escape to clear.`}
            >
              <HeatmapWeeks
                grid={review.grid}
                mode={review.mode}
                modeScale={review.modeScale}
                keyboardDate={controls.keyboardDate}
                selectedDate={controls.selectedDay?.date}
                highlightKey={controls.highlightKey}
                timing={timing}
                handlers={controls.handlers}
              />
            </section>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {controls.announcement}
      </p>

      <MobileMonthlySummary
        mode={review.mode}
        monthlyExpense={review.stats.monthlyExpense}
        monthlyIncome={review.stats.monthlyIncome}
        monthlyNet={review.stats.monthlyNet}
        selectedMonth={selectedMonth}
        onSelectMonth={controls.selectMonth}
      />

      <div className="mt-4 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-sm tabular-nums sm:gap-x-6">
        <HeatmapDayDetail
          hoveredDay={review.hoveredDay}
          selectedDay={controls.selectedDay}
          monthlyDetail={monthlyDetail}
        />
      </div>
    </motion.section>
  )
}

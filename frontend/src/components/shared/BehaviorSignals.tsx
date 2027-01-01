import { ChevronDown } from 'lucide-react'

import InsightCard from './InsightCard'
import type { InsightDescriptor } from './quickInsightsData'
import SpendSizeStrip from './SpendSizeStrip'
import type { SpendingShape } from './useInsightGroups'
import WeekdayStrip from './WeekdayStrip'
import WeekendSplit from './WeekendSplit'

const SIZE_TITLES = ['Median Transaction', 'Avg Transaction', 'Biggest Transaction']

/** The behaviour figures: the three with a shape are drawn, the rest stay cells. */
export default function BehaviorSignals({ signals, spending }: Readonly<{
  signals: readonly InsightDescriptor[]
  spending: SpendingShape
}>) {
  // With nothing spent there is no shape to draw, and the cells say so in words.
  const pick = (title: string) => (spending.total > 0 ? signals.find((item) => item.title === title) : undefined)
  const weekend = pick('Weekend Spending')
  const peak = pick('Peak Spending Day')
  const sizes = spending.median > 0 ? SIZE_TITLES.map(pick).filter((item) => item !== undefined) : []
  const drawn = [weekend, peak, ...sizes]
  const cells = signals.filter((item) => !drawn.includes(item))

  return (
    <details open className="group/signals">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-md py-2 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
        <span className="flex-1">Behavior signals</span>
        <span className="text-xs font-normal text-muted-foreground tabular-nums">
          {signals.length} metrics
        </span>
        <ChevronDown
          className="size-4 text-muted-foreground transition-transform duration-150 group-open/signals:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="mt-2 space-y-tile">
        {(weekend || peak || sizes.length > 0) && (
          <div className="grid gap-tile lg:auto-cols-fr lg:grid-flow-col">
            {weekend && <WeekendSplit item={weekend} spending={spending} />}
            {sizes.length > 0 && <SpendSizeStrip items={sizes} spending={spending} />}
            {peak && <WeekdayStrip item={peak} peakDay={spending.peakDay} />}
          </div>
        )}
        {cells.length > 0 && (
          <div className="ledger-band ledger-flow-grid">
            {cells.map((item, index) => (
              <InsightCard key={item.title} item={item} index={index} stackBelowSm />
            ))}
          </div>
        )}
      </div>
    </details>
  )
}

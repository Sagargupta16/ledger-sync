import { Money } from '@/components/ui'
import { colors } from '@/constants/colors'

import type { InsightDescriptor } from './quickInsightsData'
import SignalPanel from './SignalPanel'
import SplitBar from './SplitBar'
import type { SpendingShape } from './useInsightGroups'

/** Weekend spending against weekdays as one bar. */
export default function WeekendSplit({ item, spending }: Readonly<{ item: InsightDescriptor; spending: SpendingShape }>) {
  const parts = [
    { label: 'Weekends', value: spending.weekend, fill: colors.app.purple },
    { label: 'Weekdays', value: spending.weekday, fill: colors.app.blue },
  ]
  return (
    <SignalPanel title={item.title} value={item.value} index={0}>
      <SplitBar parts={parts} height={60} />
      <ul className="flex flex-wrap justify-between gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {parts.map(({ label, value, fill }) => (
          <li key={label}>
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: fill }} />
              {label}
            </span>
            <Money value={value} className="mt-0.5 block text-left text-sm" />
          </li>
        ))}
      </ul>
    </SignalPanel>
  )
}

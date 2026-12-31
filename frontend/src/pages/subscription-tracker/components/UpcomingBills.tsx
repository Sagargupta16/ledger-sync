import { useMemo } from 'react'

import BillsTimeline from '@/components/shared/BillsTimeline'
import type { RecurringTransaction } from '@/hooks/api/useAnalyticsV2'

import { upcomingBills } from '../upcomingBills'

export default function UpcomingBills({ items, today }: Readonly<{ items: RecurringTransaction[]; today: string }>) {
  const { bills, end } = useMemo(() => upcomingBills(items, today), [items, today])
  return (
    <section aria-labelledby="upcoming-bills" className="ledger-panel p-4 sm:p-5">
      <h2 id="upcoming-bills" className="text-xs font-medium text-muted-foreground">Next 30 days</h2>
      <BillsTimeline bills={bills} start={today} end={end} />
    </section>
  )
}

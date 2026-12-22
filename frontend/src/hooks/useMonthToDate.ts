import { useQuery } from '@tanstack/react-query'

import { monthlyAggregationOptions } from '@/hooks/api/useAnalytics'
import { isPartialMonth } from '@/lib/dateUtils'
import { monthToDateRange } from '@/lib/monthSoFar'

/**
 * Income, spending and savings from the 1st to today, for the faded month on a
 * trend chart. Null on the month's last day (it is then a finished month), with
 * nothing recorded yet, and while loading or failed: the chart then simply ends
 * at the last finished month, so this read never blocks a page.
 */
export function useMonthToDate(enabled = true) {
  const { month, start_date, end_date } = monthToDateRange()
  const inProgress = isPartialMonth(month)
  const { data } = useQuery({
    ...monthlyAggregationOptions({ start_date, end_date }),
    enabled: enabled && inProgress,
  })
  const row = inProgress ? data?.[month] : undefined
  if (!row) return null
  return { month, income: row.income, expense: Math.abs(row.expense), savings: row.net_savings }
}

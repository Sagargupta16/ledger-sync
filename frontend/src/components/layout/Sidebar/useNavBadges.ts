import { useMemo } from 'react'

import { ROUTES } from '@/constants'
import { RECURRING_COMMITMENTS_PARAMS } from '@/hooks/api/recurringCommitmentsParams'
import {
  useAnomalyCounts,
  useBudgets,
  useRecurringTransactions,
} from '@/hooks/api/useAnalyticsV2'
import { getDateKey, getTodayKey, inclusiveDaySpan } from '@/lib/dateUtils'
import { hasAmountDue, isAcceptedRecurringCommitment } from '@/lib/recurringCalculations'
import type { Budget, RecurringTransaction } from '@/services/api/analyticsV2'

function countAlertBadges(
  anomalyCount: number,
  budgets: readonly Budget[],
  recurring: readonly RecurringTransaction[],
  todayKey: string,
): Record<string, number> {
  const counts: Record<string, number> = {}

  if (anomalyCount > 0) counts[ROUTES.ANOMALIES] = anomalyCount

  const budgetCount = budgets.filter(
    (item) => item.usage_pct >= item.alert_threshold,
  ).length
  if (budgetCount > 0) counts[ROUTES.BUDGETS] = budgetCount

  // The Bill Calendar plots accepted Expense commitments with an amount, on ledger (IST) days.
  const billCount = recurring.filter((item) => {
    if (item.type !== 'Expense' || !isAcceptedRecurringCommitment(item, todayKey)) return false
    if (!item.next_expected || !hasAmountDue(item)) return false
    const dueKey = getDateKey(item.next_expected)
    return dueKey >= todayKey && inclusiveDaySpan(todayKey, dueKey) - 1 <= 7
  }).length
  if (billCount > 0) counts[ROUTES.BILL_CALENDAR] = billCount

  return counts
}

/** Items waiting for attention, by route, for the rail and the phone drawer. */
export function useNavBadges(): Record<string, number> {
  const { data: budgets = [] } = useBudgets({ active_only: true })
  // The envelope count, not the row list: rows stop at the handler's limit.
  // `include_reviewed: false` already excludes reviewed and dismissed rows.
  const anomalyCount = useAnomalyCounts({ include_reviewed: false }).data?.count ?? 0
  // The Bill Calendar badge counts bills due in 7 days, so it must match what
  // that page plots: commitments only, not habit repeats, at every confidence
  // (min_confidence 0, the same params and cache entry as the Dashboard and
  // Bill Calendar; omitting it applies the backend default of 50).
  const { data: recurring = [] } = useRecurringTransactions(RECURRING_COMMITMENTS_PARAMS)

  const todayKey = getTodayKey()
  return useMemo(
    () => countAlertBadges(anomalyCount, budgets, recurring, todayKey),
    [anomalyCount, budgets, recurring, todayKey],
  )
}

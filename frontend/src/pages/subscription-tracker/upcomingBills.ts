import type { TimelineBill } from '@/components/shared/billsTimelineLayout'
import type { RecurringTransaction } from '@/hooks/api/useAnalyticsV2'
import { addDaysToKey, monthKeysBetween } from '@/lib/dateUtils'
import { buildBillMap } from '@/pages/bill-calendar/billUtils'

const WINDOW_DAYS = 30

/**
 * Every recurring bill from today to thirty days ahead, on the days the Bill
 * Calendar places it, so a weekly bill appears once per week.
 */
export function upcomingBills(items: RecurringTransaction[], today: string): {
  end: string
  bills: TimelineBill[]
} {
  const end = addDaysToKey(today, WINDOW_DAYS)
  const active = items.filter((item) => item.is_active)
  const bills = monthKeysBetween(today.slice(0, 7), end.slice(0, 7)).flatMap((month) => {
    const placed = buildBillMap(active, Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, today)
    return [...placed.values()].flat().map((bill) => ({
      key: `${month}-${bill.key}`,
      name: bill.name,
      date: `${month}-${String(bill.day).padStart(2, '0')}`,
      amount: bill.amount,
    }))
  })
  return { end, bills: bills.filter((bill) => bill.date >= today && bill.date <= end) }
}

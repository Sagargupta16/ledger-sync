import type { MonthlyTrendRow } from './types'

/** Lowest rate the axis shows: a month of tiny income can read -5,000% and would flatten every other bar. */
export const RATE_FLOOR = -100

export interface SavingsRateRow {
  /** `YYYY-MM`. */
  readonly month: string
  /** The month's own rate; null without income, which draws no bar. */
  readonly rate: number | null
  /** The running rate on the last recorded day up to this month's end. */
  readonly running: number | null
  /** `running` held at the axis floor, for the line. */
  readonly runningDrawn: number | null
}

/** Joins each completed month's own rate with the running rate as it stood at that month's end. */
export function buildSavingsRateRows(
  months: readonly Pick<MonthlyTrendRow, 'month' | 'rawSavingsRate'>[],
  daily: readonly { readonly date: string; readonly savingsRate: number }[],
): SavingsRateRow[] {
  let day = 0
  let running: number | null = null
  return months.map(({ month, rawSavingsRate }) => {
    // Both series run oldest first.
    while (day < daily.length && daily[day].date.slice(0, 7) <= month) running = daily[day++].savingsRate
    return {
      month,
      rate: rawSavingsRate,
      running,
      runningDrawn: running === null ? null : Math.max(RATE_FLOOR, running),
    }
  })
}

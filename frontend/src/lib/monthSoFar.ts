/**
 * The month in progress on a monthly trend chart: drawn faded beside the
 * finished months, and never part of an average, peak, growth rate or total.
 */

import { getTodayKey } from './dateUtils'

export interface MonthSoFar {
  /** `YYYY-MM` of the month in progress. */
  readonly month: string
  readonly value: number
}

/** A chart row; the month in progress carries `soFar` in place of the series' own keys. */
export type SoFarRow<T extends { month: string }> = Partial<T> & {
  month: string
  soFar?: number
  /** Joins the last finished month to the month so far; drawn, never listed. */
  soFarLine?: number
}

/** Series specs for the two keys above, so the value axis covers them. */
export const SO_FAR_SERIES = [{ key: 'soFar' }, { key: 'soFarLine' }] as const

/**
 * The 1st of the current month through today, on the ledger calendar. It stops
 * at today because a ledger can hold rows dated later in the month, and money
 * not yet received is not "so far".
 */
export function monthToDateRange(now: Date = new Date()) {
  const today = getTodayKey(now)
  const month = today.slice(0, 7)
  return { month, start_date: `${month}-01`, end_date: today }
}

/** Append the month in progress after `rows`; `rows` itself when there is none, or it is already there. */
export function withMonthSoFar<K extends string, T extends { month: string } & Record<K, number>>(
  rows: readonly T[],
  key: K,
  soFar: MonthSoFar | null,
): readonly SoFarRow<T>[] {
  const last = rows.at(-1)
  if (!soFar || !last || last.month >= soFar.month) return rows
  return [
    ...rows.slice(0, -1),
    { ...last, soFarLine: last[key] },
    { month: soFar.month, soFar: soFar.value, soFarLine: soFar.value } as SoFarRow<T>,
  ]
}

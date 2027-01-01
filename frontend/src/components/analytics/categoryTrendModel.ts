/**
 * Pure bucketing behind the category and subcategory trend cards: the same daily
 * sums as a month grid (the heatmap) or as one line per name.
 */

import { bucketDate, calculateCumulativeData, formatBucketLabel, type Granularity } from '@/lib/chartPeriodUtils'
import { monthKeysBetween } from '@/lib/dateUtils'

import { resolveGranularity } from './timeSeriesControls'

/** One day's sum for one name (a category or a subcategory). */
export interface DailyAmount {
  readonly date: string
  readonly name: string
  readonly amount: number
}

type ChartRows = Array<Record<string, number | string>>

/** Most lines drawn at once; more turn the chart into a tangle. */
const TOP_LINES = 6

/** Past this many months, Auto draws months: weeks make a tangle of crossing lines. */
const AUTO_MONTHLY_ABOVE = 6

function lineGranularity(rows: readonly DailyAmount[], override: Granularity | 'auto'): Granularity {
  if (rows.length === 0) return 'day'
  const dates = rows.map((row) => row.date)
  const months = dates.map((date) => date.slice(0, 7)).sort((a, b) => a.localeCompare(b))
  if (override === 'auto' && monthKeysBetween(months[0], months.at(-1)!).length > AUTO_MONTHLY_ABOVE) return 'month'
  return resolveGranularity(dates, override)
}

/** Sums by period, and the names ranked by their total, largest first. */
function groupByPeriod(rows: readonly DailyAmount[], granularity: Granularity) {
  const periods = new Map<string, Map<string, number>>()
  const totals = new Map<string, number>()
  for (const { date, name, amount } of rows) {
    const period = bucketDate(date, granularity)
    const sums = periods.get(period) ?? new Map<string, number>()
    periods.set(period, sums.set(name, (sums.get(name) ?? 0) + amount))
    totals.set(name, (totals.get(name) ?? 0) + amount)
  }
  const ranked = [...totals].sort((a, b) => b[1] - a[1])
  return { periods, ranked, keys: [...periods.keys()].sort((a, b) => a.localeCompare(b)) }
}

export interface MonthGrid {
  /** Every month from the first with spending to the last, gaps included (YYYY-MM). */
  readonly months: readonly string[]
  readonly rows: readonly { readonly name: string; readonly values: readonly number[]; readonly total: number }[]
}

/** One row per name, one column per month. */
export function buildMonthGrid(rows: readonly DailyAmount[]): MonthGrid {
  const { periods, ranked, keys } = groupByPeriod(rows, 'month')
  const months = keys.length > 0 ? monthKeysBetween(keys[0], keys.at(-1)!) : []
  return {
    months,
    rows: ranked.map(([name, total]) => ({
      name,
      total,
      values: months.map((month) => periods.get(month)?.get(name) ?? 0),
    })),
  }
}

/** The grid as chart rows, one per month, for the CSV export. */
export function monthGridRows({ months, rows }: MonthGrid): ChartRows {
  return months.map((period, index) => ({
    period,
    displayPeriod: formatBucketLabel(period, 'month'),
    ...Object.fromEntries(rows.map((row) => [row.name, row.values[index]])),
  }))
}

interface TrendOptions {
  readonly granularity: Granularity | 'auto'
  readonly cumulative: boolean
  /** Fold every name past the top six into one "Other" line instead of leaving it out. */
  readonly foldRest: boolean
}

/** One line per name: the six largest, in day, week or month buckets. */
export function buildTrendLines(rows: readonly DailyAmount[], options: TrendOptions) {
  // Auto follows the data span, so daily noise doesn't drown a long trend.
  const granularity = lineGranularity(rows, options.granularity)
  const { periods, ranked, keys } = groupByPeriod(rows, granularity)
  const top = ranked.slice(0, TOP_LINES).map(([name]) => name)
  const topSet = new Set(top)
  // A real subcategory named Other that ranks in the top set is the bucket the rest fold into.
  const names = options.foldRest && ranked.length > TOP_LINES && !topSet.has('Other') ? [...top, 'Other'] : top

  const data: ChartRows = keys.map((period) => {
    const entry: Record<string, number | string> = { period, displayPeriod: formatBucketLabel(period, granularity) }
    for (const name of names) entry[name] = 0
    for (const [name, amount] of periods.get(period) ?? []) {
      const line = topSet.has(name) ? name : 'Other'
      if (topSet.has(name) || options.foldRest) entry[line] = (entry[line] as number) + amount
    }
    return entry
  })
  return { names, granularity, chartData: options.cumulative ? calculateCumulativeData(data, names) : data }
}

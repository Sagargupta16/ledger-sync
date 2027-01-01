import { useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useDataDateRange } from '@/hooks/api/useAnalytics'
import { analyticsV2Keys, useDailySummaries } from '@/hooks/api/useAnalyticsV2'
import { usePreferences } from '@/hooks/api/usePreferences'
import { useStablePeriodData } from '@/hooks/useStablePeriodData'
import { usePreferencesStore } from '@/store/preferencesStore'
import { parseFYLabelStartYear } from '@/lib/dateRanges'
import { getCurrentMonth, getFYFromDate, getTodayKey, toLocalDateKey, type AnalyticsViewMode } from '@/lib/dateUtils'
import { blockingError, refreshFailed, retryFailed } from '@/lib/queryStatus'
import { savingsRatePercentFromNet } from '@/lib/savingsRate'
import { analyticsV2Service } from '@/services/api/analyticsV2'
import type { DayCell } from './components/DayOfWeekChart'
import { accumulateStats, bestWorstMonths, buildMonthlyBarData } from './heatmapStats'
import { aggregateFromDailySummaries, buildDayCells, deriveMonthLabels, quartileCuts } from './heatmapUtils'
import { heatmapCellValue } from './components/heatmapLevels'
import { MONTHS_SHORT, type HeatmapMode } from './types'

/** Largest page `/analytics/v2/daily-summaries` accepts (`Query(le=3000)`). */
const MAX_DAILY_SUMMARY_ROWS = 3000

/** A year this young has nothing to review yet. */
const EARLY_DAYS = 14

/**
 * The date whose year the page opens on: a year ago during the first two weeks
 * of a new period, when the ledger reaches back before it; otherwise today.
 */
function reviewDate(today: string, startMonth: number, minDate: string | null | undefined): string {
  const year = Number(today.slice(0, 4))
  const justStarted = Number(today.slice(5, 7)) === startMonth && Number(today.slice(8, 10)) <= EARLY_DAYS
  const periodStart = `${year}-${String(startMonth).padStart(2, '0')}-01`
  return justStarted && minDate && minDate < periodStart ? `${year - 1}${today.slice(4)}` : today
}

/**
 * Year in Review reads server rollups only: `/data-date-range` for the bounds
 * and the empty state, and `/analytics/v2/daily-summaries` for the heatmap,
 * stats and monthly bars of the selected year.
 *
 * It used to download the full ledger as a fallback and rebuild the day totals
 * client-side whenever the daily rollups did not span the whole window, which
 * for the current year was always (the window ends on Dec 31, the rollups on
 * the last transaction). The two paths could not agree once a realised loss
 * was classified: the rollups keep a classified loss out of `expense` and
 * subtract it from `net`, the client path decided losses from name patterns.
 * Days absent from the rollup are days with no transaction at all, so the
 * rollup alone is the complete answer.
 */
export function useYearInReview() {
  const preferencesQuery = usePreferences()
  const dateRangeQuery = useDataDateRange()

  const { data: preferences } = preferencesQuery
  const fiscalYearStartMonth = preferences?.fiscal_year_start_month || 4
  const defaultTimeRange = usePreferencesStore((state) => state.displayPreferences.defaultTimeRange)

  const [mode, setMode] = useState<HeatmapMode>('expense')
  const [hoveredDay, setHoveredDay] = useState<DayCell | null>(null)

  const prefMode = defaultTimeRange as AnalyticsViewMode
  const [viewMode, setViewMode] = useState<AnalyticsViewMode>(prefMode === 'fy' ? 'fy' : 'yearly')
  // Bounds from /data-date-range: same non-deleted, non-excluded rows as the
  // ledger, without sorting every row's date on the client.
  const { minDate, maxDate } = dateRangeQuery
  const dataDateRange = useMemo(() => ({ minDate, maxDate }), [minDate, maxDate])

  // null until the user picks a period, so the default follows the preferences
  // and data bounds when they arrive and never overwrites a deliberate choice.
  const [pickedYear, setCurrentYear] = useState<number | null>(null)
  const [currentMonth, setCurrentMonth] = useState(getCurrentMonth())
  const [pickedFY, setCurrentFY] = useState<string | null>(null)
  // The ledger's IST calendar, not the browser's: a viewer in another timezone
  // would otherwise open on a different year or month than the data's.
  const today = getTodayKey()
  const currentYear = pickedYear ?? Number(reviewDate(today, 1, minDate).slice(0, 4))
  const currentFY =
    pickedFY ?? getFYFromDate(reviewDate(today, fiscalYearStartMonth, minDate), fiscalYearStartMonth)

  // `parseFYLabelStartYear` reads both label forms. The old `FY\s?(\d{4})-(\d{2})`
  // regex required the two-year form, so a January-start FY ("FY 2024") never
  // matched and the FY view silently fell back to the calendar year.
  const selectedYear = useMemo(() => {
    if (viewMode === 'fy') return parseFYLabelStartYear(currentFY) ?? currentYear
    return currentYear
  }, [viewMode, currentYear, currentFY])
  const isFYMode = viewMode === 'fy'

  const period = useMemo(() => {
    const startDate = isFYMode
      ? new Date(selectedYear, fiscalYearStartMonth - 1, 1)
      : new Date(selectedYear, 0, 1)
    const endDate = isFYMode
      ? new Date(selectedYear + 1, fiscalYearStartMonth - 1, 0)
      : new Date(selectedYear, 11, 31)
    // Local-component keys: startDate/endDate are built from local components
    // (new Date(year, ...)), so toISOString() would roll them back a day in IST
    // and drop the boundary day from the window.
    return { startDate, endDate, startStr: toLocalDateKey(startDate), endStr: toLocalDateKey(endDate) }
  }, [selectedYear, isFYMode, fiscalYearStartMonth])

  // One request serves every year: the endpoint's largest page (3,000 stored
  // days, ~8 years of activity; the same request Quick Insights makes), so
  // stepping through years is instant, as it was on the full ledger. Only when
  // that page is full AND starts after the selected period -- a ledger longer
  // than the page -- is the period fetched on its own (at most 366 rows).
  const historyQuery = useDailySummaries({ limit: MAX_DAILY_SUMMARY_ROWS })
  const history = historyQuery.data
  const historyCovers =
    history !== undefined &&
    (history.length < MAX_DAILY_SUMMARY_ROWS || (history[0]?.date ?? '') <= period.startStr)
  const periodParams = { start_date: period.startStr, end_date: period.endStr }
  const periodQuery = useQuery({
    queryKey: analyticsV2Keys.dailySummaries(periodParams),
    queryFn: () => analyticsV2Service.getDailySummaries(periodParams),
    staleTime: Infinity,
    enabled: history !== undefined && !historyCovers,
    placeholderData: keepPreviousData,
  })
  const needsPeriodQuery = history !== undefined && !historyCovers
  const summariesSource = needsPeriodQuery ? periodQuery : historyQuery

  // The heatmap, stats and bars render from ONE period: while a year the
  // shared page does not cover is fetched on its own, the previous year's
  // figures and window stay on screen (marked as updating) instead of the
  // page swapping to its skeleton, then switch together. See
  // `useStablePeriodData`.
  const periodLabel = isFYMode ? currentFY : String(selectedYear)
  const stable = useStablePeriodData({ period, selectedYear, isFYMode, periodLabel }, [
    {
      data: historyCovers ? history : periodQuery.data,
      isPlaceholderData: needsPeriodQuery && periodQuery.isPlaceholderData,
      isError: summariesSource.isError,
      dataUpdatedAt: summariesSource.dataUpdatedAt,
    },
  ])
  const shown = stable.period
  const [dailySummaries] = stable.data

  // `useDataDateRange` exposes the bounds, not the query's data: a ledger with
  // rows has a min date, which is what "this read has something to show" means.
  const dateRangeRead = { data: minDate ?? maxDate, isError: dateRangeQuery.isError, refetch: dateRangeQuery.refetch }
  const statusReads = [
    dateRangeRead,
    historyQuery,
    needsPeriodQuery ? periodQuery : null,
    preferencesQuery,
  ]
  // Only a read with nothing to show blocks the page; one that failed but kept
  // its data raises `refreshFailed`.
  const isError = blockingError(statusReads)
  const isLoading =
    !isError &&
    (dateRangeQuery.isLoading || stable.isInitialLoad || preferencesQuery.isPending)

  const { grid, monthLabels } = useMemo(() => {
    const { dayExpenses, dayIncomes, dayNets } = aggregateFromDailySummaries(
      dailySummaries ?? [],
      shown.period.startStr,
      shown.period.endStr,
    )
    const { cells } = buildDayCells(
      shown.period.startDate,
      shown.period.endDate,
      dayExpenses,
      dayIncomes,
      dayNets,
    )
    const labels = deriveMonthLabels(cells)

    return { grid: cells, monthLabels: labels }
  }, [dailySummaries, shown.period])

  // Colour levels rank the days that have happened, not their share of the peak.
  const modeScale = useMemo(
    () => quartileCuts(grid.filter((c) => c.date <= today).map((c) => heatmapCellValue(c, mode))),
    [grid, mode, today],
  )

  const stats = useMemo(() => {
    const acc = accumulateStats(grid)
    const { totalExpense, totalIncome, totalNet, elapsedDays, monthlyExpense } = acc

    // The month holding today is still in progress, so it cannot be ranked
    // against complete months.
    const inProgressMonth = grid.find((cell) => cell.isToday)?.month ?? null
    const { best: bestMonth, worst: worstMonth } = bestWorstMonths(monthlyExpense, inProgressMonth)
    // Per elapsed day, not per spending day: dividing by days WITH spending
    // skipped every zero-spend day and overstated the average.
    const dailyAvg = elapsedDays > 0 ? totalExpense / elapsedDays : 0

    // Savings = income - spending - classified realised losses: the rollup's
    // per-day `net` already subtracts the loss that `expense` holds out.
    // `totalIncome - totalExpense` put the loss back into savings.
    return {
      ...acc,
      totalSavings: totalNet,
      savingsRate: savingsRatePercentFromNet(totalNet, totalIncome) ?? 0,
      dailyAvg,
      bestMonth: bestMonth >= 0 ? MONTHS_SHORT[bestMonth] : 'N/A',
      worstMonth: worstMonth >= 0 ? MONTHS_SHORT[worstMonth] : 'N/A',
    }
  }, [grid])

  const monthlyBarData = useMemo(
    () => buildMonthlyBarData(stats, shown.isFYMode, shown.selectedYear, fiscalYearStartMonth),
    [stats, shown.isFYMode, shown.selectedYear, fiscalYearStartMonth],
  )

  const retry = () => {
    void retryFailed(statusReads)
  }

  return {
    /** The ledger holds at least one row (drives the upload empty state). */
    hasData: Boolean(maxDate),
    isLoading,
    isSettling: stable.isSettling,
    isError,
    refreshFailed: refreshFailed(statusReads),
    retry,
    mode,
    setMode,
    hoveredDay,
    setHoveredDay,
    viewMode,
    setViewMode,
    currentYear,
    setCurrentYear,
    currentMonth,
    setCurrentMonth,
    currentFY,
    setCurrentFY,
    dataDateRange,
    fiscalYearStartMonth,
    /** The year the figures belong to; the previous one while settling. */
    selectedYear: shown.selectedYear,
    isFYMode: shown.isFYMode,
    /** Heading label for the shown period ("2025" or the FY label). */
    periodLabel: shown.periodLabel,
    grid,
    modeScale,
    monthLabels,
    stats,
    monthlyBarData,
  }
}

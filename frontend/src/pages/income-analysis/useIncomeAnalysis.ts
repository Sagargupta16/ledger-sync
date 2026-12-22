import { useMemo } from 'react'
import { useSearchParams } from 'react-router'

import { keepPreviousData, useQuery } from '@tanstack/react-query'

import {
  categoryBreakdownOptions,
  dataDateRangeOptions,
  earningStartEvidenceOptions,
  incomeAnalysisOptions,
} from '@/hooks/api/useAnalytics'
import { usePreferences } from '@/hooks/api/usePreferences'
import {
  hasNoCompleteMonthBasis,
  useAnalyticsTimeFilter,
} from '@/hooks/useAnalyticsTimeFilter'
import { usePaletteSnapshot } from '@/hooks/usePaletteSnapshot'
import { useStablePeriodData } from '@/hooks/useStablePeriodData'
import { rawColors } from '@/constants/colors'
import { ROLLING_AVG_MONTHS } from '@/lib/chartUtils'
import { dropPartialMonth } from '@/lib/dateUtils'
import { monthToDateRange, type MonthSoFar } from '@/lib/monthSoFar'
import { analysisPeriodLabel, resolveEarningStart } from '@/lib/finance/analysisPeriod'
import { computeIncomeMetrics } from '@/lib/finance/incomeMetrics'
import { INCOME_CATEGORY_COLORS } from '@/lib/preferencesUtils'
import { blockingError, refreshFailed, retryFailed } from '@/lib/queryStatus'
import { resolveIncomeClassification } from '@/store/preferencesStore'

export interface IncomeCategoryDatum {
  readonly name: string
  readonly category: string
  readonly value: number
  readonly color: string
}

export interface MonthlyIncomeDatum {
  readonly month: string
  readonly label: string
  readonly income: number
  /**
   * `undefined` for the leading months with no full rolling window behind them.
   * LineSeries skips non-number points, which is what keeps the "3m avg" line
   * from claiming a 1- or 2-month mean is a 3-month one.
   */
  readonly incomeAvg: number | undefined
}

/** The earlier of two `YYYY-MM-DD` keys, or whichever one is present. */
function earlierDateKey(a: string | null | undefined, b: string | null | undefined) {
  if (a && b) return a < b ? a : b
  return a ?? b
}

export function useIncomeAnalysis() {
  const [searchParams, setSearchParams] = useSearchParams()
  const categoryFilter = searchParams.get('category')
  const preferencesQuery = usePreferences()
  const dateRangeQuery = useQuery(dataDateRangeOptions())
  const savedEarningStart = resolveEarningStart(preferencesQuery.data?.earning_start_date, [])
  const needsEarningEvidence = savedEarningStart.source !== 'saved'
  // Focused read-only daily category aggregates, independent of chart/source
  // selection. A gift or refund cannot establish the employment boundary.
  const earningEvidenceQuery = useQuery({
    ...earningStartEvidenceOptions(),
    enabled: preferencesQuery.isSuccess && needsEarningEvidence,
  })
  const earningStart = useMemo(() => resolveEarningStart(
    preferencesQuery.data?.earning_start_date,
    (earningEvidenceQuery.data ?? []).map((row) => ({ ...row, type: 'Income' })),
  ), [preferencesQuery.data?.earning_start_date, earningEvidenceQuery.data])

  const dateBounds = useMemo(
    () => ({
      minDate: dateRangeQuery.data?.min_date ?? undefined,
      maxDate: dateRangeQuery.data?.max_date ?? undefined,
    }),
    [dateRangeQuery.data],
  )
  const { dateRange, partialPeriod, isRangePartialOnly, timeFilterProps } =
    useAnalyticsTimeFilter(dateBounds)
  // The backend matches cashbacks against exactly this list and owns no
  // preference fallback of its own (`cashback_categories or []` in
  // calculations.py), so sending the raw wire value meant an unconfigured user
  // -- whose column default is the JSON string "[]" -- got a cashback total of 0.
  // Resolve the group here so the sent list carries the shipped defaults.
  const cashbackCategories = useMemo(
    () =>
      preferencesQuery.data
        ? resolveIncomeClassification(preferencesQuery.data).nonTaxable
        : [],
    [preferencesQuery.data],
  )

  const incomeQuery = useQuery({
    ...incomeAnalysisOptions({
      start_date: dateRange.start_date ?? undefined,
      end_date: dateRange.end_date ?? undefined,
      category: categoryFilter ?? undefined,
      cashback_categories: cashbackCategories,
    }),
    enabled: preferencesQuery.isSuccess && dateRangeQuery.isSuccess,
    placeholderData: keepPreviousData,
  })
  // Read only to gate the commit: the Income Sources section renders its own
  // copy for the window this hook hands it (same factory and key).
  const sourcesQuery = useQuery({
    ...categoryBreakdownOptions({
      transaction_type: 'income',
      start_date: dateRange.start_date ?? undefined,
      end_date: dateRange.end_date ?? undefined,
    }),
    placeholderData: keepPreviousData,
  })

  // The month in progress up to today, drawn faded on the Income Trend and in
  // none of its figures. No status read: without it the chart ends a month earlier.
  const { month: currentMonth, ...monthToDate } = monthToDateRange()
  const soFarQuery = useQuery({
    ...incomeAnalysisOptions({
      ...monthToDate,
      category: categoryFilter ?? undefined,
      cashback_categories: cashbackCategories,
    }),
    enabled: preferencesQuery.isSuccess,
  })

  // Everything below renders from ONE window: while a newly selected period
  // (or source) loads, the previous window's figures and the range they were
  // fetched for stay on screen together and switch in one render once both
  // reads have the new one. See `useStablePeriodData`.
  const stable = useStablePeriodData(
    { dateRange, partialPeriod, isRangePartialOnly, categoryFilter },
    [incomeQuery, sourcesQuery],
  )
  const shown = stable.period
  const [income] = stable.data
  const totalIncome = income?.total_income ?? 0
  const cashbacksTotal = income?.cashbacks_total ?? 0

  // Theme-scoped palette copies, so the memo re-runs on a theme toggle.
  const incomeColors = usePaletteSnapshot(INCOME_CATEGORY_COLORS)
  const textColors = usePaletteSnapshot(rawColors.text)
  const incomeTypeChartData = useMemo<IncomeCategoryDatum[]>(() => {
    return Object.entries(income?.category_breakdown ?? {})
      .filter(([, value]) => value > 0)
      .map(([category, value]) => ({
        name: category,
        category,
        value,
        color: incomeColors[category] || textColors.tertiary,
      }))
      .sort((a, b) => b.value - a.value)
  }, [income, incomeColors, textColors])

  const primaryIncomeType = incomeTypeChartData[0]?.name || 'N/A'
  const primaryIncomeValue = incomeTypeChartData[0]?.value ?? 0
  const primaryShare = totalIncome > 0 ? (primaryIncomeValue / totalIncome) * 100 : 0
  const cashbackShare = totalIncome > 0 ? (cashbacksTotal / totalIncome) * 100 : 0

  /**
   * Month-by-month income for the trend chart, averages and growth rate.
   *
   * The in-progress month is dropped: salary lands late in the month, so on the
   * real ledger July showed 9,911 against ~226k-267k for Apr-Jun. Charted as a
   * peer that reads as income collapsing, and the numbers derived from it were
   * flatly wrong -- growth rate -95.6% (true: +18.1%) and average monthly income
   * 181,968 (true: 239,320). This is a rates-and-averages surface end to end;
   * the period TOTAL (`totalIncome`) still counts the partial month.
   *
   * When the drop empties the series -- one month of history on the default
   * all-time view, or a `?category=X` source whose only rows are this month --
   * the partial month is KEPT rather than charting nothing. Everything derived
   * from it then abstains (`growthRate`/`peakIncome` come back `undefined`) so
   * the cards render a dash instead of a confident 0% beside a real total.
   */
  const hasPartialOnlyBasis = useMemo(
    () =>
      hasNoCompleteMonthBasis(
        shown.isRangePartialOnly,
        dropPartialMonth(income?.monthly_data ?? [], 'month').length,
      ) && (income?.monthly_data?.length ?? 0) > 0,
    [income, shown.isRangePartialOnly],
  )

  const {
    monthlyTrendData, rollingAvgPointCount, avgIncome, incomeSeries,
    peakIncome, growthRate, averagePeriod,
  } = useMemo(() => computeIncomeMetrics(income?.monthly_data ?? [], {
    earningStartDate: earningStart.date,
    startDate: shown.dateRange.start_date,
    endDate: earlierDateKey(shown.dateRange.end_date, dateBounds.maxDate),
  }), [income, earningStart.date, shown.dateRange, dateBounds.maxDate])

  const soFarIncome = soFarQuery.data?.monthly_data.find((row) => row.month === currentMonth)?.income
  const hasSoFar = shown.partialPeriod !== null && soFarIncome !== undefined && shown.categoryFilter === categoryFilter
  const monthSoFar = useMemo<MonthSoFar | null>(
    () => (hasSoFar ? { month: currentMonth, value: soFarIncome } : null),
    [hasSoFar, currentMonth, soFarIncome],
  )

  const clearCategoryFilter = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('category')
    setSearchParams(next, { replace: true })
  }

  const statusReads = [
    preferencesQuery,
    dateRangeQuery,
    incomeQuery,
    needsEarningEvidence ? earningEvidenceQuery : null,
  ]
  const retry = () => {
    void retryFailed(statusReads)
  }

  // Only a read with nothing to show blocks the page; one that failed but kept
  // its data raises `refreshFailed`.
  const isError = blockingError(statusReads)

  return {
    // The income read counts only until the first snapshot commits; after that
    // a period change settles in place instead of swapping in the skeleton.
    isLoading: !isError && (
      preferencesQuery.isPending || dateRangeQuery.isPending || incomeQuery.isPending ||
      stable.isInitialLoad ||
      (needsEarningEvidence && earningEvidenceQuery.isPending)
    ),
    isSettling: stable.isSettling,
    isError,
    refreshFailed: refreshFailed(statusReads),
    retry,
    /** The source in the URL, for the filter banner (a control, so live). */
    categoryFilter,
    clearCategoryFilter,
    /** The window the figures belong to; the previous one while settling. */
    dateRange: shown.dateRange,
    partialPeriod: shown.partialPeriod,
    noCompleteMonthBasis: hasPartialOnlyBasis,
    timeFilterProps,
    totalIncome,
    cashbacksTotal,
    peakIncome,
    growthRate,
    primaryIncomeType,
    primaryShare,
    cashbackShare,
    incomeTypeChartData,
    monthlyTrendData,
    monthSoFar,
    rollingAvgPointCount,
    rollingAvgMonths: ROLLING_AVG_MONTHS,
    avgIncome,
    incomeSeries,
    earningsPeriodLabel: analysisPeriodLabel(averagePeriod),
    earningStart,
  }
}

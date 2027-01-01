import { useMemo, useState } from 'react'

import { usePreferences } from '@/hooks/api/usePreferences'
import {
  getAnalyticsDateRange,
  getFYFromDate,
  getTodayKey,
  type AnalyticsViewMode,
} from '@/lib/dateUtils'
import { usePreferencesStore } from '@/store/preferencesStore'

/**
 * Clamp a start date to the earning-start preference when it is on. A display
 * crop: charts begin at the earning date, the ledger is untouched.
 */
export function clampStartToEarningStart(
  startDate: string | null,
  earningStartDate: string | null,
  useEarningStartDate: boolean,
): string | null {
  if (!useEarningStartDate || !earningStartDate) return startDate
  const cutoff = earningStartDate.substring(0, 10)
  if (!startDate) return cutoff
  return startDate < cutoff ? cutoff : startDate
}

/** The day a page opens on: today, or the last day with data when the ledger ends earlier. */
export function openingDay(today: string, lastDataDay: string | undefined): string {
  return lastDataDay && lastDataDay < today ? lastDataDay.substring(0, 10) : today
}

/** A saved default the page does not offer falls back to its first mode. */
function allowedMode(mode: AnalyticsViewMode, availableModes: readonly AnalyticsViewMode[] | undefined) {
  if (!availableModes?.length || availableModes.includes(mode)) return mode
  return availableModes[0]
}

interface PeriodSelectionOptions {
  /** First and last day with a transaction; undefined until they load. */
  readonly minDate: string | undefined
  readonly maxDate: string | undefined
  /** Overrides the saved default view. */
  readonly defaultViewMode?: AnalyticsViewMode
  readonly availableModes?: AnalyticsViewMode[]
  /** The view before any saved default is known. */
  readonly fallbackMode?: AnalyticsViewMode
}

/**
 * The period a page shows: its view, its year, month and FY, and the date range
 * they make. The one owner of that state for the Dashboard and every analytics page.
 */
export function usePeriodSelection({
  minDate,
  maxDate,
  defaultViewMode,
  availableModes,
  fallbackMode = 'fy',
}: PeriodSelectionOptions) {
  const { data: preferences } = usePreferences()
  const fiscalYearStartMonth = preferences?.fiscal_year_start_month || 4
  const storedMode = usePreferencesStore((s) => s.displayPreferences.defaultTimeRange)
  const earningStartDate = usePreferencesStore((s) => s.earningStartDate)
  const useEarningStartDate = usePreferencesStore((s) => s.useEarningStartDate)

  const [viewMode, setViewMode] = useState<AnalyticsViewMode>(() =>
    allowedMode(defaultViewMode ?? ((storedMode as AnalyticsViewMode) || fallbackMode), availableModes),
  )
  // The ledger's IST calendar, not the browser's. A month with no rows yet (the
  // 1st, or a late import) would open every page on zeros, so the seed is the
  // last day with data.
  const opening = openingDay(getTodayKey(), maxDate)
  const [currentYear, setCurrentYear] = useState(() => Number(opening.slice(0, 4)))
  const [currentMonth, setCurrentMonth] = useState(() => opening.slice(0, 7))
  const [currentFY, setCurrentFY] = useState(() => getFYFromDate(opening, fiscalYearStartMonth))

  // State is seeded once, before preferences and the data dates arrive, so both
  // are applied during render until the user picks for themselves. Gates are
  // state, not refs, so each adjustment is a pure function of the render.
  const [periodPicked, setPeriodPicked] = useState(false)
  const [viewPicked, setViewPicked] = useState(false)
  const [syncedPeriod, setSyncedPeriod] = useState<string | null>(null)
  const [syncedView, setSyncedView] = useState<string | null>(null)

  const periodKey = `${opening}|${fiscalYearStartMonth}`
  if (!periodPicked && syncedPeriod !== periodKey) {
    setSyncedPeriod(periodKey)
    setCurrentYear(Number(opening.slice(0, 4)))
    setCurrentMonth(opening.slice(0, 7))
    setCurrentFY(getFYFromDate(opening, fiscalYearStartMonth))
  }

  // From the query data, not the store: the store hydrates in an effect after
  // this render and may still hold the previous session's range.
  const savedMode = preferences?.default_time_range
  if (!viewPicked && !defaultViewMode && savedMode && syncedView !== savedMode) {
    setSyncedView(savedMode)
    setViewMode(allowedMode(savedMode as AnalyticsViewMode, availableModes))
  }

  const pickPeriod = <T,>(setter: (value: T) => void) => (value: T) => {
    setPeriodPicked(true)
    setViewPicked(true)
    setter(value)
  }

  const dateRange = useMemo(() => {
    const raw = getAnalyticsDateRange({ viewMode, currentYear, currentMonth, currentFY, fiscalYearStartMonth })
    return {
      ...raw,
      start_date: clampStartToEarningStart(raw.start_date, earningStartDate, useEarningStartDate),
    }
  }, [viewMode, currentYear, currentMonth, currentFY, fiscalYearStartMonth, earningStartDate, useEarningStartDate])

  return {
    viewMode,
    setViewMode: (mode: AnalyticsViewMode) => {
      setViewPicked(true)
      setViewMode(mode)
    },
    currentYear,
    setCurrentYear: pickPeriod(setCurrentYear),
    currentMonth,
    setCurrentMonth: pickPeriod(setCurrentMonth),
    currentFY,
    setCurrentFY: pickPeriod(setCurrentFY),
    fiscalYearStartMonth,
    dateRange,
    /** The steps the period control offers. */
    minDate: minDate && (clampStartToEarningStart(minDate, earningStartDate, useEarningStartDate) ?? minDate),
    maxDate,
  }
}

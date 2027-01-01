import { addMonthsToMonthKey, type AnalyticsViewMode, getFYFromDate, parseFYLabelStartYear, shiftFYLabel } from '@/lib/dateUtils'
import { formatDate } from '@/lib/formatters'

import type { PeriodOption } from './PeriodStepper'

export interface PeriodPosition {
  readonly viewMode: AnalyticsViewMode
  readonly currentYear: number
  readonly currentMonth: string
  readonly currentFY: string
  readonly fiscalYearStartMonth: number
}

/** The chosen period as one text key, whatever its kind. */
export function periodKey({ viewMode, currentYear, currentMonth, currentFY }: PeriodPosition): string {
  if (viewMode === 'yearly') return String(currentYear)
  return viewMode === 'monthly' ? currentMonth : currentFY
}

/** The period `steps` away from `key`, or null when the key cannot be read. */
export function shiftPeriod(key: string, steps: number, { viewMode, fiscalYearStartMonth }: PeriodPosition): string | null {
  if (viewMode === 'yearly') return String(Number(key) + steps)
  return viewMode === 'monthly' ? addMonthsToMonthKey(key, steps) : shiftFYLabel(key, steps, fiscalYearStartMonth)
}

/** Month keys and years order as text; fiscal-year labels by the year they start in. */
function rank(key: string, mode: AnalyticsViewMode): string {
  return mode === 'fy' ? String(parseFYLabelStartYear(key) ?? '') : key
}

function keyOfDate(date: string, { viewMode, fiscalYearStartMonth }: PeriodPosition): string {
  // Read from the text: `new Date('2024-01-01')` is UTC midnight, the month before west of UTC.
  if (viewMode === 'yearly') return date.slice(0, 4)
  return viewMode === 'monthly' ? date.slice(0, 7) : getFYFromDate(date, fiscalYearStartMonth)
}

const monthLabel = (key: string, month: 'short' | 'long') => formatDate(`${key}-01`, { month, year: 'numeric' })

export function periodLabel(key: string, mode: AnalyticsViewMode): string {
  return mode === 'monthly' ? monthLabel(key, 'short') : key
}

/**
 * Every period from the newest data to the oldest, widened to hold the chosen
 * one, so a period past the last import can still step back to it.
 */
export function periodOptions(position: PeriodPosition, minDate: string, maxDate: string): PeriodOption[] {
  const { viewMode } = position
  const current = periodKey(position)
  const ordered = [keyOfDate(minDate, position), keyOfDate(maxDate, position), current]
    .sort((a, b) => rank(a, viewMode).localeCompare(rank(b, viewMode)))
  const oldest = rank(ordered[0], viewMode)
  const options: PeriodOption[] = []
  for (let key: string | null = ordered[2]; key && rank(key, viewMode) >= oldest; key = shiftPeriod(key, -1, position)) {
    options.push({ value: key, label: viewMode === 'monthly' ? monthLabel(key, 'long') : key })
  }
  return options
}

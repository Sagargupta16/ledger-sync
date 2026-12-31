import { formatMonthKey } from '@/lib/dateUtils'

/** "All time", "Dec 2026" or "Apr 2026 to Dec 2026" for a committed date range. */
export function periodLabel(range: { start_date?: string; end_date?: string }): string {
  const { start_date: start, end_date: end } = range
  if (!start) return 'All time'
  if (!end) return `Since ${formatMonthKey(start)}`
  if (start.slice(0, 7) === end.slice(0, 7)) return formatMonthKey(start)
  const sameYear = start.slice(0, 4) === end.slice(0, 4)
  return `${formatMonthKey(start, sameYear ? { month: 'short' } : undefined)} to ${formatMonthKey(end)}`
}

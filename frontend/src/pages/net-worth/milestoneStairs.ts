/** Month rows and step marks behind the milestone staircase; dates and values come from the milestone rows. */

import { addMonthsToMonthKey, monthKeysBetween } from '@/lib/dateUtils'

import type { MilestoneRow } from './netWorthProjection'

/** Months of flat tread after the last step, as a share of the whole span. */
const TAIL_SHARE = 0.04

export interface StairRow {
  /** `YYYY-MM`. */
  readonly month: string
  /** Highest target reached by this month; null after the anchor month (or the last one reached). */
  readonly reached: number | null
  /** Highest target expected by this month, starting from `reached` where that line ends. */
  readonly expected: number | null
  /** `expected` without the joining point, for the tooltip. */
  readonly due: number | null
}

export interface StairStep {
  readonly row: MilestoneRow
  readonly month: string
  readonly isNext: boolean
}

export interface Stairs {
  readonly rows: readonly StairRow[]
  /** One step per month, the highest target of the month when several were crossed together. */
  readonly steps: readonly StairStep[]
}

/**
 * "3mo" / "1y 2mo" / "2y" between two `YYYY-MM` months. Calendar months, because the
 * reader sees it beside a month name: Jan to Feb is 1mo even when the ETA is 1.9 months off.
 */
export function formatMonthsAway(fromMonth: string, month: string): string {
  const months = monthKeysBetween(fromMonth, month).length - 1
  if (months < 1) return 'this month'
  if (months < 12) return `${months}mo`
  const years = Math.floor(months / 12)
  const rem = months % 12
  return rem > 0 ? `${years}y ${rem}mo` : `${years}y`
}

/** The first target not reached yet; the milestone rows run low to high. */
export const nextMilestone = (rows: readonly MilestoneRow[]): MilestoneRow | undefined =>
  rows.find((row) => row.status === 'upcoming')

/** Null when no target has a date, so there is nothing to place along a time axis. */
export function buildStairs(milestones: readonly MilestoneRow[], anchorMonth: string): Stairs | null {
  const next = nextMilestone(milestones)
  const byMonth = new Map<string, StairStep>()
  for (const row of milestones) {
    if (row.date === null) continue
    const month = row.date.slice(0, 7)
    const isNext = row === next
    // Low to high, so a later row replaces a lower one; the next target keeps its mark.
    const kept = byMonth.get(`${row.status}${month}`)
    if (!kept?.isNext) byMonth.set(`${row.status}${month}`, { row, month, isNext })
  }
  const steps = [...byMonth.values()]
  if (steps.length === 0) return null

  const dated = milestones.filter((row) => row.date !== null)
  const months = [anchorMonth, ...steps.map((step) => step.month)].sort((a, b) => a.localeCompare(b))
  const first = months[0]
  const last = months.at(-1) ?? anchorMonth
  const tail = Math.max(1, Math.round(monthKeysBetween(first, last).length * TAIL_SHARE))
  const highest = (status: MilestoneRow['status'], month: string) => dated.reduce<number | null>(
    (top, row) => (row.status === status && (row.date ?? '').slice(0, 7) <= month ? Math.max(top ?? 0, row.value) : top),
    null,
  )
  const hasExpected = steps.some((step) => step.row.status === 'upcoming')
  const base = highest('achieved', last) ?? 0
  // A past window's anchor can sit before targets reached since; the solid line then runs on to the last of them.
  const joint = dated.reduce(
    (latest, row) => (row.status === 'achieved' && (row.date ?? '').slice(0, 7) > latest ? (row.date ?? '').slice(0, 7) : latest),
    anchorMonth,
  )
  const rows = monthKeysBetween(first, addMonthsToMonthKey(last, tail)).map((month): StairRow => {
    const due = month >= joint ? highest('upcoming', month) : null
    return {
      month,
      reached: month <= joint ? highest('achieved', month) : null,
      expected: hasExpected && month >= joint ? (due ?? base) : null,
      due,
    }
  })
  return { rows, steps }
}

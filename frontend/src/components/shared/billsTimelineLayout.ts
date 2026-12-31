import { inclusiveDaySpan } from '@/lib/dateUtils'

export interface TimelineBill {
  readonly key: string
  readonly name: string
  /** `YYYY-MM-DD`. */
  readonly date: string
  readonly amount: number
}

export interface TimelineStop {
  readonly date: string
  readonly bills: readonly TimelineBill[]
  readonly total: number
  /** Centre of the dot, px from the left edge. */
  readonly x: number
  readonly size: number
  /** False when a larger neighbour's label already takes this space. */
  readonly labelled: boolean
}

const MIN_DOT = 10
const MAX_DOT = 26
/** Room a short amount such as "₹12.3K" needs, with a gap to the next one. */
const LABEL_WIDTH = 52

/** One stop per due date, placed by day, sized by the square root of its total. */
export function layoutBills(
  bills: readonly TimelineBill[], start: string, end: string, width: number,
): TimelineStop[] {
  const byDate = new Map<string, TimelineBill[]>()
  for (const bill of bills) {
    if (bill.date < start || bill.date > end) continue
    byDate.set(bill.date, [...(byDate.get(bill.date) ?? []), bill])
  }
  const totals = [...byDate].map(([date, due]) => ({
    date, bills: due, total: due.reduce((sum, bill) => sum + Math.abs(bill.amount), 0),
  }))
  const largest = Math.max(...totals.map((stop) => stop.total), 1)
  const lastDay = Math.max(1, inclusiveDaySpan(start, end) - 1)
  const inset = LABEL_WIDTH / 2
  const track = Math.max(0, width - inset * 2)

  const labelledAt: number[] = []
  return totals
    // Largest first, so a crowded stretch keeps the label of its biggest bill.
    .sort((a, b) => b.total - a.total)
    .map((stop) => {
      const x = inset + ((inclusiveDaySpan(start, stop.date) - 1) / lastDay) * track
      const labelled = labelledAt.every((other) => Math.abs(other - x) >= LABEL_WIDTH)
      if (labelled) labelledAt.push(x)
      return { ...stop, x, labelled, size: MIN_DOT + Math.sqrt(stop.total / largest) * (MAX_DOT - MIN_DOT) }
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}

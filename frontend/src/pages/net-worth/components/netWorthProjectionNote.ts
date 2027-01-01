import { formatCurrency, formatPercent } from '@/lib/formatters'

import { PROJECTION_HORIZON_MONTHS, type SavingsGrowth } from '../netWorthCompound'

/** How the projection was built, and why it is a straight line when it is one. */
export function projectionNote(monthlyGrowth: number, growth: SavingsGrowth): string {
  const saving = `${formatCurrency(monthlyGrowth)}/month`
  const tail = 'The shaded range is ±1σ; market returns are not included. Estimates, not advice.'
  if (growth.rate === 0) {
    const reason = growth.years < 2
      ? 'Compounding needs 24 complete months in this range to measure how your savings grow'
      : `Your yearly savings were not positive at both ends of the last ${growth.years} years, so their growth cannot be measured`
    return `Straight-line projection at ${saving} in average savings. ${reason}. ${tail}`
  }
  const pace = formatPercent(Math.abs(growth.rate) * 100)
  const capped = growth.measured !== null && growth.measured !== growth.rate
    ? ` (measured ${formatPercent(growth.measured * 100)}, held to ${formatPercent(growth.rate * 100)})`
    : ''
  const years = PROJECTION_HORIZON_MONTHS / 12
  return `Compound projection: your average saving of ${saving} ${growth.rate > 0 ? 'grows' : 'shrinks'} ${pace} a year for the ${years} years shown, the CAGR of your yearly savings over the last ${growth.years} years${capped}. Milestone dates past them keep the saving at its year-${years} level. The grey dashed line adds the same saving every month, with no growth. ${tail}`
}

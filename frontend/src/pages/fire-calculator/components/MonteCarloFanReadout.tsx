import { createPortal } from 'react-dom'

import { useCartesian } from '@/components/charts/chartContext'
import { formatCurrencyShort } from '@/lib/formatters'

import { formatRunShare } from '../monteCarloFormat'

interface MonteCarloFanReadoutProps {
  /** Where the figures go: a block above the chart. */
  readonly slot: HTMLElement | null
  /** Age shown while no age is touched. */
  readonly restAge: number
}

/** The fan chart's tooltip on phones: the touched age's figures above the plot, never over it. */
export default function MonteCarloFanReadout({ slot, restAge }: MonteCarloFanReadoutProps) {
  const { rows, activeIndex } = useCartesian()
  const row = activeIndex === null ? rows.find((candidate) => candidate.age === String(restAge)) : rows[activeIndex]
  if (!slot || !row) return null
  const money = (key: string) => formatCurrencyShort(Number(row[key]))
  const figures = [
    { label: `Median run at age ${String(row.age)}`, value: money('p50') },
    { label: 'Middle half of runs', value: `${money('p25')} to ${money('p75')}` },
    { label: '80% of runs', value: `${money('p10')} to ${money('p90')}` },
    { label: 'Out of money before this age', value: formatRunShare(Number(row.depleted)) },
  ]
  return createPortal(
    <dl aria-live={activeIndex === null ? 'off' : 'polite'} aria-atomic="true" className="text-xs leading-5">
      {figures.map(({ label, value }) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="whitespace-nowrap font-semibold tabular-nums text-foreground">{value}</dd>
        </div>
      ))}
    </dl>,
    slot,
  )
}

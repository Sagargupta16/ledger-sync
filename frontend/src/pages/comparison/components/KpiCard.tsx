import type { ReactNode } from 'react'

import { StatTile } from '@/components/shared/StatTiles'
import { formatCurrency, formatPercent } from '@/lib/formatters'

import { pctChange } from '../utils'
import { ChangeIcon } from './ChangeIcon'
import { KpiBar } from './KpiBar'

interface KpiCardProps {
  title: string
  valueA: number
  valueB: number
  labelA: string
  labelB: string
  /** DOM text color. Pass a `colors.*` var() token, not a resolved hex, so it follows a theme toggle. */
  color: string
  invertChange?: boolean
  isPercent?: boolean
  icon: ReactNode
  index: number
  /** The one filled card of the row. */
  tone?: 'ink'
}

export function KpiCard({
  title, valueA, valueB, labelA, labelB, color, invertChange, isPercent, icon, index, tone,
}: Readonly<KpiCardProps>) {
  const change = isPercent ? valueB - valueA : pctChange(valueB, valueA)
  const isPositive = change >= 0
  // Treat a sub-1 swing as flat: neutral icon AND neutral text, so a "0.9%"
  // change never reads as a green win / red loss it isn't.
  const isFlat = Math.abs(change) < 1
  const isGood = invertChange ? !isPositive : isPositive
  let changeColorClass = 'text-muted-foreground'
  if (!isFlat) {
    changeColorClass = isGood ? 'text-app-green' : 'text-app-red'
  }
  const fmtVal = (v: number) => (isPercent ? formatPercent(v) : formatCurrency(v))
  // Both bars share one scale: a rate runs to 100%, an amount to the larger of the two periods.
  const barMax = Math.max(Math.abs(valueA), Math.abs(valueB), isPercent ? 100 : 1)

  return (
    <StatTile
      index={index}
      tone={tone}
      icon={icon}
      color={color}
      label={title}
      value={fmtVal(valueB)}
      note={labelB}
    >
      <KpiBar value={valueB} max={barMax} color={color} ariaLabel={`${title} ${labelB}: ${fmtVal(valueB)}`} />
      <div className="mb-1 mt-2">
        <KpiBar value={valueA} max={barMax} color={color} faded ariaLabel={`${title} ${labelA}: ${fmtVal(valueA)}`} />
      </div>
      <p className="mb-3 text-pretty text-xs leading-5 text-text-tertiary">
        {labelA}: <span className="tabular-nums">{fmtVal(valueA)}</span>
      </p>
      <span className={`inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,currentColor_12%,transparent)] px-2 py-0.5 text-xs font-semibold tabular-nums ${changeColorClass}`}>
        <ChangeIcon change={change} />
        {change > 0 ? '+' : ''}{change.toFixed(1)}{isPercent ? ' pts' : '%'}
      </span>
    </StatTile>
  )
}

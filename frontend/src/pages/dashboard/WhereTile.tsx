import { Link } from 'react-router'

import SplitBar from '@/components/shared/SplitBar'
import { ROUTES } from '@/constants'
import { colors, cssVar } from '@/constants/colors'
import { formatPercent } from '@/lib/formatters'

import Tile from './Tile'

const TOP = 3
/** One hue in fading steps by rank; everything else is neutral. */
const RANK_FILL = [
  colors.app.blue,
  `color-mix(in srgb, ${colors.app.blue} 62%, var(--color-surface-1))`,
  `color-mix(in srgb, ${colors.app.blue} 36%, var(--color-surface-1))`,
]
const REST_FILL = cssVar('--overlay-6')

/** Whole percents that add to 100: the points lost to rounding down go to the largest fractions. */
function wholeShares(exact: readonly number[]): number[] {
  const shares = exact.map(Math.floor)
  const left = 100 - shares.reduce((sum, share) => sum + share, 0)
  const byFraction = exact.map((_, i) => i).sort((a, b) => (exact[b] % 1) - (exact[a] % 1))
  for (const i of byFraction.slice(0, left)) shares[i] += 1
  return shares
}

/** The three largest spending categories as shares of one bar. */
export default function WhereTile({ categories, period, settling, index, className }: Readonly<{
  /** Largest first. */
  categories: readonly { name: string; value: number }[]
  period: string
  settling: boolean
  index: number
  className?: string
}>) {
  const total = categories.reduce((sum, row) => sum + row.value, 0)
  const rest = categories.slice(TOP)
  const parts = categories.slice(0, TOP).map((row, i) => ({
    ...row, fill: RANK_FILL[i], to: `${ROUTES.SPENDING_ANALYSIS}?category=${encodeURIComponent(row.name)}`,
  }))
  if (rest.length > 0) {
    parts.push({
      name: `${rest.length} more`, value: rest.reduce((sum, row) => sum + row.value, 0), fill: REST_FILL, to: ROUTES.SPENDING_ANALYSIS,
    })
  }
  const shares = wholeShares(parts.map((part) => (part.value / total) * 100))

  return (
    <Tile title="Where it went" to={ROUTES.SPENDING_ANALYSIS} period={period} index={index} className={className} settling={settling}>
      {total === 0 ? (
        <p className="text-xs leading-5 text-muted-foreground">No spending in this period.</p>
      ) : (
        <>
          <SplitBar height={28} className="mt-1" parts={parts.map(({ name, value, fill }) => ({ label: name, value, fill }))} />
          <ul className="mt-2">
            {parts.map(({ name, fill, to }, i) => (
              <li key={name}>
                <Link
                  to={to}
                  className="flex min-h-11 items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-7"
                >
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: fill }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  <span className="font-medium text-foreground tabular-nums">{formatPercent(shares[i], false, 0)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Tile>
  )
}

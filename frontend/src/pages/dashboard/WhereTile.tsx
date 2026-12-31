import { motion } from 'motion/react'
import { Link } from 'react-router'

import { chartTransition } from '@/components/charts/chartMotion'
import { ROUTES } from '@/constants'
import { colors, cssVar } from '@/constants/colors'
import { formatPercent } from '@/lib/formatters'
import { useMotionStore } from '@/store/motionStore'

import Tile from './Tile'

const TOP = 3
/** One hue in fading steps by rank; everything else is neutral. */
const RANK_FILL = [
  colors.app.blue,
  `color-mix(in srgb, ${colors.app.blue} 62%, var(--color-surface-1))`,
  `color-mix(in srgb, ${colors.app.blue} 36%, var(--color-surface-1))`,
]
const REST_FILL = cssVar('--overlay-6')

/** The three largest spending categories as shares of one bar. */
export default function WhereTile({ categories, period, settling, index, className }: Readonly<{
  /** Largest first. */
  categories: readonly { name: string; value: number }[]
  period: string
  settling: boolean
  index: number
  className?: string
}>) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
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

  return (
    <Tile title="Where it went" to={ROUTES.SPENDING_ANALYSIS} period={period} index={index} className={className} settling={settling}>
      {total === 0 ? (
        <p className="text-xs leading-5 text-muted-foreground">No spending in this period.</p>
      ) : (
        <>
          <motion.div
            className="mt-1 flex h-4 w-full gap-0.5 overflow-hidden rounded"
            aria-hidden="true"
            initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            transition={chartTransition('area', !reduced, 0.2)}
          >
            {parts.map(({ name, value, fill }) => (
              <span key={name} className="h-full transition-[flex-grow] duration-300" style={{ flexGrow: value, flexBasis: 0, backgroundColor: fill }} />
            ))}
          </motion.div>
          <ul className="mt-2">
            {parts.map(({ name, value, fill, to }) => (
              <li key={name}>
                <Link
                  to={to}
                  className="flex min-h-11 items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-7"
                >
                  <span className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: fill }} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  <span className="font-medium text-foreground tabular-nums">{formatPercent((value / total) * 100, false, 0)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Tile>
  )
}

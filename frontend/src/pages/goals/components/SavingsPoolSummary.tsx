import { useMemo } from 'react'
import { motion } from 'motion/react'
import type { FinancialGoal } from '@/hooks/api/useAnalyticsV2'
import { formatCurrencyCompact, formatPercent } from '@/lib/formatters'
import { goalTypeColor } from '../constants'

/** The goal type's colour, paler for each further goal of a type, so no two segments look the same. */
function segmentColor(goalType: string, earlierOfType: number): string {
  const strength = Math.round(100 * 0.6 ** earlierOfType)
  return `color-mix(in srgb, ${goalTypeColor(goalType)} ${strength}%, var(--color-foreground))`
}

/** Whole percent of the pool; a goal that holds something never reads 0%. */
function poolShare(pct: number): string {
  return pct < 1 ? `<${formatPercent(1, false, 0)}` : formatPercent(pct, false, 0)
}

export default function SavingsPoolSummary({
  netSavings,
  totalAllocated,
  goals,
  achieved,
  effectiveAmounts,
}: Readonly<{
  netSavings: number
  totalAllocated: number
  goals: FinancialGoal[]
  achieved: number
  effectiveAmounts: Record<number, number>
}>) {
  const unallocated = netSavings - totalAllocated
  const overAllocated = unallocated < 0

  // Build colored segments for the allocation bar. The bar's full width is the
  // LARGER of net-savings vs allocated, so:
  //   - under-allocated: goal segments + an explicit "Unallocated" tail
  //   - over-allocated:  segments normalize to totalAllocated (fill 100%, no clipping)
  // This keeps every segment proportional and honest in both directions.
  const { segments, barTotal } = useMemo(() => {
    const denom = Math.max(netSavings, totalAllocated)
    if (denom <= 0) return { segments: [], barTotal: 0 }
    const segs = goals
      .filter((g) => (effectiveAmounts[g.id] ?? 0) > 0)
      .map((g, index, shown) => {
        const amount = effectiveAmounts[g.id] ?? 0
        return {
          id: g.id,
          name: g.name,
          amount,
          pct: (amount / denom) * 100,
          color: segmentColor(g.goal_type, shown.slice(0, index).filter((other) => other.goal_type === g.goal_type).length),
        }
      })
    return { segments: segs, barTotal: denom }
  }, [goals, effectiveAmounts, netSavings, totalAllocated])

  const unallocatedPct = barTotal > 0 && unallocated > 0 ? (unallocated / barTotal) * 100 : 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="ledger-panel ink-surface p-panel"
    >
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="text-panel-title text-foreground">Savings Pool</h3>
        <p className="text-xs tabular-nums text-muted-foreground">{achieved} of {goals.length} goals achieved</p>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-4">
        <div className="min-w-0">
          <p className="mb-1 text-xs leading-4 text-text-tertiary">Total Net Savings</p>
          <p className="ledger-figure whitespace-nowrap text-xs font-bold text-foreground min-[360px]:text-base sm:text-xl">
            {formatCurrencyCompact(netSavings)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="mb-1 text-xs leading-4 text-text-tertiary">Total Allocated</p>
          <p className="ledger-figure whitespace-nowrap text-xs font-bold text-app-blue min-[360px]:text-base sm:text-xl">
            {formatCurrencyCompact(totalAllocated)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="mb-1 text-xs leading-4 text-text-tertiary">Unallocated</p>
          <p
            className={`ledger-figure whitespace-nowrap text-xs font-bold min-[360px]:text-base sm:text-xl ${
              unallocated >= 0 ? 'text-app-green' : 'text-app-red'
            }`}
          >
            {formatCurrencyCompact(unallocated)}
          </p>
        </div>
      </div>

      {/* Allocation bar */}
      {barTotal > 0 && (
        <div>
          <div className="w-full h-3 bg-[var(--overlay-2)] rounded-full overflow-hidden flex">
            {segments.map((seg) => (
              <div
                key={seg.id}
                className="h-full overflow-hidden first:rounded-l-full last:rounded-r-full"
                style={{ width: `${seg.pct}%` }}
                title={`${seg.name}: ${formatCurrencyCompact(seg.amount)}`}
              >
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full w-full origin-left"
                  style={{ backgroundColor: seg.color }}
                />
              </div>
            ))}
            {unallocatedPct > 0 && (
              <div
                className="h-full overflow-hidden first:rounded-l-full last:rounded-r-full"
                style={{ width: `${unallocatedPct}%` }}
                title={`Unallocated: ${formatCurrencyCompact(unallocated)}`}
              >
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full w-full origin-left bg-[var(--overlay-5)]"
                />
              </div>
            )}
          </div>
          {overAllocated && (
            <p className="mt-2 text-xs text-app-red">
              Over-allocated by {formatCurrencyCompact(Math.abs(unallocated))}. The bar shows the total allocated.
            </p>
          )}
          {/* Legend */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
            {segments.map((seg) => (
              <div key={seg.id} className="flex items-center gap-1.5 text-xs text-text-secondary">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: seg.color }} />
                {seg.name} ({poolShare(seg.pct)})
              </div>
            ))}
            {unallocated > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-text-tertiary">
                <span className="w-2.5 h-2.5 rounded-full inline-block bg-[var(--overlay-5)]" />
                Unallocated ({poolShare(unallocatedPct)})
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  )
}

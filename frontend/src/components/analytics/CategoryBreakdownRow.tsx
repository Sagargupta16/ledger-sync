import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight, ChevronDown, type LucideIcon } from 'lucide-react'

import ProgressBar from '@/components/shared/ProgressBar'
import Sparkline from '@/components/shared/Sparkline'
import { Money } from '@/components/ui'
import { DISCLOSURE_TRANSITION } from '@/constants/animations'
import { readable } from '@/constants/colors'
import { formatPercent } from '@/lib/formatters'

import type { buildCategories } from './categoryBreakdownUtils'

interface CategoryBreakdownRowProps {
  readonly category: ReturnType<typeof buildCategories>['categories'][number]
  readonly avgLabel: string | null
  /** Replaces the colour dot. */
  readonly icon?: LucideIcon
  readonly expanded: boolean
  readonly onToggle: () => void
  /** Adds an arrow that opens the category's transactions. */
  readonly onOpen?: () => void
}

/** One category: its share, amount and 12-month trend, opening to its subcategories. */
export default function CategoryBreakdownRow({ category: cat, avgLabel, icon: Icon, expanded, onToggle, onOpen }: CategoryBreakdownRowProps) {
  const hasSubcategories = cat.subcategories.length > 0

  return (
    <motion.div layout="position" className="relative">
      <div className={`-mx-2 flex items-stretch rounded-2xl transition-colors duration-150 ${expanded ? 'bg-[var(--overlay-3)]' : 'hover:bg-[var(--overlay-2)]'}`}>
        <button
          type="button"
          onClick={onToggle}
          disabled={!hasSubcategories}
          aria-expanded={hasSubcategories ? expanded : undefined}
          className={`group min-h-11 min-w-0 flex-1 rounded-2xl px-2 py-3 text-left disabled:opacity-100 ${hasSubcategories ? 'cursor-pointer' : 'cursor-default'}`}
        >
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_1rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] sm:gap-tile">
            {Icon ? (
              <span
                className="row-span-2 flex size-8 shrink-0 items-center justify-center rounded-full sm:row-span-1"
                style={{ backgroundColor: `color-mix(in srgb, ${cat.color} 16%, transparent)`, color: readable(cat.color) }}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
            ) : (
              <span
                className="row-span-2 size-3 shrink-0 rounded-full sm:row-span-1"
                style={{ backgroundColor: cat.color }}
              />
            )}

            {/* Name + compact meta (subcategory count, monthly average
                with its divisor). Reuses data already on the row -- no
                extra fetch. */}
            <span className="col-span-2 min-w-0 sm:col-span-1">
              <span className="block text-sm font-medium text-foreground sm:truncate">
                {cat.name}
              </span>
              {(cat.subcategories.length > 0 || avgLabel) ? (
                <span className="block text-[11px] text-text-tertiary sm:truncate">
                  {cat.subcategories.length > 0 && (
                    <>{cat.subcategories.length} {cat.subcategories.length === 1 ? 'subcategory' : 'subcategories'}</>
                  )}
                  {cat.subcategories.length > 0 && avgLabel && (
                    <span className="text-text-quaternary"> &middot; </span>
                  )}
                  {avgLabel}
                </span>
              ) : null}
            </span>

            {/* Percentage + Amount */}
            <span className="col-start-2 row-start-2 shrink-0 text-xs tabular-nums text-muted-foreground sm:col-auto sm:row-auto">
              {formatPercent(cat.percent)}
            </span>
            <Money
              value={cat.total}
              width="md"
              bold
              className="col-span-2 col-start-3 row-start-2 text-sm sm:col-auto sm:row-auto"
            />


            {/* Expand chevron */}
            {hasSubcategories && (
              <motion.div
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="col-start-4 row-start-1 text-text-tertiary group-hover:text-foreground sm:col-auto sm:row-auto"
              >
                <ChevronDown className="w-4 h-4" />
              </motion.div>
            )}
          </div>

          {/* Proportional bar + 12-month sparkline.
              Bar answers "how much of total?" (and respects the active
              date filter), sparkline answers "trending up or down across
              the last year?". The sparkline is ALWAYS the last 12
              completed months regardless of the selected range -- the
              title says so, so a filtered amount + full-year trend don't
              read as contradicting each other. */}
          <div className="mt-2 flex items-center gap-3">
            <ProgressBar
              value={cat.percent}
              color={cat.color}
              className="flex-1"
            />
            {cat.monthlyHistory.length >= 2 ? (
              <Sparkline
                variant="compact"
                data={cat.monthlyHistory}
                color={cat.color}
                ariaLabel={`${cat.name} trend over the last 12 months`}
                title={`${cat.name}: last 12 completed months, whatever period is selected`}
              />
            ) : (
              // Holds the sparkline's width, so every bar is on the same scale.
              <span aria-hidden="true" className="w-20 shrink-0" />
            )}
          </div>
        </button>
        {onOpen && (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Open ${cat.name} transactions`}
            title={`Open ${cat.name} transactions`}
            className="flex w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-app-blue"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Expanded subcategories */}
      <AnimatePresence mode="popLayout">
        {expanded && hasSubcategories && (
          <motion.div
            {...DISCLOSURE_TRANSITION}
            // The row button above resizes with this category's data (its sparkline
            // and average come from a second query), which moves this panel.
            layoutDependency={cat}
            className="overflow-hidden"
          >
            <div className="ml-3 mr-1 sm:ml-6 sm:mr-2 py-1 space-y-0.5">
              {cat.subcategories.map((sub) => (
                <div
                  key={sub.name}
                  className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-[var(--overlay-2)] transition-colors duration-150"
                >
                  {/* Indent marker */}
                  <div
                    className="w-1.5 h-1.5 rounded-full shrink-0 opacity-60"
                    style={{ backgroundColor: cat.color }}
                  />

                  <span className="text-xs text-foreground flex-1 truncate">
                    {sub.name}
                  </span>

                  {/* Subcategory bar */}
                  <div className="hidden w-20 shrink-0 sm:block">
                    <ProgressBar
                      value={sub.percent}
                      color={`color-mix(in srgb, ${cat.color} 70%, transparent)`}
                    />
                  </div>

                  <span className="text-xs text-text-tertiary tabular-nums shrink-0 w-10 text-right">
                    {sub.percent > 0 && sub.percent < 1 ? '<1%' : formatPercent(sub.percent, false, 0)}
                  </span>
                  <Money value={sub.amount} width="md" className="text-xs" />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

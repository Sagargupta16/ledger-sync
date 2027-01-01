import type { LucideIcon } from 'lucide-react'

import { ProgressBar } from '@/components/shared'
import { colors } from '@/constants/colors'
import { formatCurrency, formatPercent } from '@/lib/formatters'

interface BudgetRuleCardProps {
  readonly title: string
  readonly subtitle: string
  readonly icon: LucideIcon
  readonly value: number
  readonly percent: number
  readonly target: string
  /** Numeric goal (% of income) -- drives the target tick on the bar. */
  readonly targetPercent: number
  readonly isOverBudget: boolean
  /** The part's colour in the bar above. Pass a `colors.*` var() token, so it follows a theme toggle. */
  readonly accentColor: string
}

/** One leg of the rule (Needs, Wants or Savings): its amount, and its share of income against the target. */
export function BudgetRuleCard({ title, subtitle, icon: Icon, value, percent, target, targetPercent, isOverBudget, accentColor }: BudgetRuleCardProps) {
  const statusColorClass = isOverBudget ? 'text-app-red' : 'text-app-green'
  const deltaPts = percent - targetPercent

  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex items-start gap-3">
        <span
          className="shrink-0 rounded-full p-2"
          style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 16%, transparent)`, color: accentColor }}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 pb-2 pt-3 tabular-nums">
        <p className={`text-xl font-semibold ${value < 0 ? 'text-app-red' : 'text-foreground'}`}>{formatCurrency(value)}</p>
        <p className={`text-sm font-medium ${statusColorClass}`}>{formatPercent(percent)}</p>
      </div>
      {/* The actual share against a tick at the target, so each part answers
          "are you above or below goal?" on its own. */}
      <ProgressBar
        value={percent}
        max={100}
        target={targetPercent}
        color={isOverBudget ? colors.financial.expense : accentColor}
        height={10}
        ariaLabel={`${title} is ${percent.toFixed(0)} percent of income against a ${targetPercent} percent target`}
      />
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Target: {target} of income
        {Number.isFinite(deltaPts) && Math.abs(deltaPts) >= 0.5 && (
          <span className={statusColorClass}>
            {' '}&middot; {deltaPts > 0 ? '+' : ''}{deltaPts.toFixed(0)} pts vs target
          </span>
        )}
      </p>
    </div>
  )
}

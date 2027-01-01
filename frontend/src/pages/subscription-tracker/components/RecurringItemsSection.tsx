import { Repeat } from 'lucide-react'

import { CollapsibleSection } from '@/components/ui'
import type {
  RecurringTransaction,
  RecurringTransactionPatch,
} from '@/hooks/api/useAnalyticsV2'
import { formatCurrency } from '@/lib/formatters'
import { summarizeRecurringCommitments, type RecurringMonthlySubtotal } from '@/lib/recurringCalculations'

import { RecurringCard } from './RecurringCard'

type RecurringUpdate = Omit<RecurringTransactionPatch, 'id'>

interface RecurringItemsSectionProps {
  readonly title: string
  readonly description?: string
  readonly items: RecurringTransaction[]
  readonly asOfDateKey: string
  readonly muted?: boolean
  /** Closed until asked for, for a list long enough to bury the ones below it. */
  readonly collapsible?: boolean
  readonly onUpdate: (id: number, patch: RecurringUpdate) => void
  readonly onDelete: (id: number, name: string) => void
}

/** "₹X expense/mo · ₹Y income/mo", or empty when neither applies. */
function monthlyFigures({ monthlyExpense, monthlyIncome }: RecurringMonthlySubtotal): string {
  return [
    monthlyExpense > 0 ? `${formatCurrency(monthlyExpense)} expense/mo` : '',
    monthlyIncome > 0 ? `${formatCurrency(monthlyIncome)} income/mo` : '',
  ].filter(Boolean).join(' · ')
}

/** What the group adds to the totals, and what it holds outside them. */
function totalsLines(items: readonly RecurringTransaction[], asOfDateKey: string): string[] {
  const summary = summarizeRecurringCommitments(items, asOfDateKey)
  const { needsReview, unassessed } = summary
  const lines: string[] = []
  const counted = monthlyFigures(summary)
  if (counted) lines.push(`${counted}, in your totals`)
  const review = monthlyFigures(needsReview)
  if (review) lines.push(`${review}, not in your totals`)
  if (unassessed.count > 0) {
    const figures = monthlyFigures(unassessed)
    lines.push(`Date or frequency unavailable: ${unassessed.count}${figures ? `, ${figures}` : ''}, not in your totals`)
  }
  return lines
}

export default function RecurringItemsSection({
  title,
  description,
  items,
  asOfDateKey,
  muted = false,
  collapsible = false,
  onUpdate,
  onDelete,
}: RecurringItemsSectionProps) {
  if (items.length === 0) return null

  const rows = items.map((item) => (
    <div key={item.id} className="border-t border-[var(--hairline-1)] first-of-type:border-t-0">
      <RecurringCard
        item={item}
        asOfDateKey={asOfDateKey}
        onUpdate={(patch) => onUpdate(item.id, patch)}
        onDelete={() => onDelete(item.id, item.name)}
      />
    </div>
  ))

  if (collapsible) {
    return (
      <CollapsibleSection title={title} icon={Repeat} badge={items.length.toLocaleString('en-IN')} defaultExpanded={false}>
        <div className="-mx-panel -my-4">
          {description && <p className="px-panel py-3 text-xs text-text-tertiary">{description}</p>}
          <div>{rows}</div>
        </div>
      </CollapsibleSection>
    )
  }

  return (
    <section className="ledger-panel overflow-hidden">
      <div className="space-y-1 px-panel pb-2 pt-panel">
        <h2 className={`text-panel-title ${muted ? 'text-text-tertiary' : 'text-foreground'}`}>
          {title} <span className="font-normal tabular-nums text-text-tertiary">({items.length})</span>
        </h2>
        {totalsLines(items, asOfDateKey).map((line) => (
          <p key={line} className="text-xs tabular-nums text-muted-foreground">{line}</p>
        ))}
        {description && <p className="text-xs text-text-tertiary">{description}</p>}
      </div>
      {rows}
    </section>
  )
}

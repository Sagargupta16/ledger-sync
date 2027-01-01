import type {
  RecurringTransaction,
  RecurringTransactionPatch,
} from '@/hooks/api/useAnalyticsV2'

import { RecurringCard } from './RecurringCard'

type RecurringUpdate = Omit<RecurringTransactionPatch, 'id'>

interface RecurringItemsSectionProps {
  readonly title: string
  readonly description?: string
  readonly items: RecurringTransaction[]
  readonly asOfDateKey: string
  readonly muted?: boolean
  readonly onUpdate: (id: number, patch: RecurringUpdate) => void
  readonly onDelete: (id: number, name: string) => void
}

export default function RecurringItemsSection({
  title,
  description,
  items,
  asOfDateKey,
  muted = false,
  onUpdate,
  onDelete,
}: RecurringItemsSectionProps) {
  if (items.length === 0) return null

  return (
    <section className="ledger-panel overflow-hidden">
      <div className="space-y-1 px-panel pb-2 pt-panel">
        <h2 className={`text-panel-title ${muted ? 'text-text-tertiary' : 'text-foreground'}`}>
          {title} <span className="font-normal tabular-nums text-text-tertiary">({items.length})</span>
        </h2>
        {description && <p className="text-xs text-text-tertiary">{description}</p>}
      </div>
      {items.map((item) => (
        <div key={item.id} className="border-t border-[var(--hairline-1)] first-of-type:border-t-0">
          <RecurringCard
            item={item}
            asOfDateKey={asOfDateKey}
            onUpdate={(patch) => onUpdate(item.id, patch)}
            onDelete={() => onDelete(item.id, item.name)}
          />
        </div>
      ))}
    </section>
  )
}

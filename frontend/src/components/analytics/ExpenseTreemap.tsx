import { useState } from 'react'

import { CreditCard } from 'lucide-react'

import ViewSwitch from '@/components/ui/ViewSwitch'
import { EXPENSE_CATEGORY_COLORS } from '@/constants/categoryColors'

import CategoryBreakdown from './CategoryBreakdown'
import CategoryTreemap from './CategoryTreemap'

const VIEWS = [
  { value: 'map', label: 'Map' },
  { value: 'list', label: 'List' },
] as const

const DESCRIPTIONS = {
  map: "Tile area is each category's share of spending. Select a category to open its subcategories.",
  list: "Each category's share, amount and 12-month trend. Open one for its subcategories.",
} as const

interface ExpenseTreemapProps {
  readonly dateRange?: { start_date?: string; end_date?: string }
  /**
   * When set, only this category is rendered and auto-expanded to show
   * its subcategories, and the map opens on it. Used by deep-link
   * flows (``/spending?category=Food``).
   */
  readonly categoryFilter?: string | null
}

export default function ExpenseTreemap({ dateRange, categoryFilter }: ExpenseTreemapProps) {
  const [view, setView] = useState<'map' | 'list'>('map')
  const title = categoryFilter ? `${categoryFilter} Breakdown` : 'Expense Breakdown'

  return (
    <div className="ledger-panel min-w-0 p-panel">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-panel-title text-foreground">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{DESCRIPTIONS[view]}</p>
        </div>
        <ViewSwitch options={VIEWS} value={view} onChange={setView} />
      </div>
      {view === 'map' ? (
        <CategoryTreemap dateRange={dateRange} categoryFilter={categoryFilter} />
      ) : (
        <CategoryBreakdown
          bare
          transactionType="expense"
          dateRange={dateRange}
          headerTitle={title}
          colorMap={EXPENSE_CATEGORY_COLORS}
          categoryFilter={categoryFilter}
          emptyIcon={CreditCard}
          emptyTitle={categoryFilter ? `No ${categoryFilter} spending in this range` : 'No expense data available'}
          emptyDescription={
            categoryFilter
              ? 'Pick a longer time range, or clear the category filter.'
              : 'Upload your transaction data to see your expense breakdown.'
          }
          emptyActionLabel={categoryFilter ? undefined : 'Upload Data'}
          emptyActionHref={categoryFilter ? undefined : '/upload'}
        />
      )}
    </div>
  )
}

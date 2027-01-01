import { useState } from 'react'

import EnhancedSubcategoryAnalysis from '@/components/analytics/EnhancedSubcategoryAnalysis'
import MultiCategoryTimeAnalysis from '@/components/analytics/MultiCategoryTimeAnalysis'
import ViewSwitch from '@/components/ui/ViewSwitch'

const SCOPES = [
  { value: 'categories', label: 'Categories' },
  { value: 'subcategories', label: 'Subcategories' },
] as const

const DESCRIPTIONS = {
  categories: 'Every expense category over time.',
  subcategories: 'Compare the subcategories inside one spending category.',
} as const

interface SpendingTrendsCardProps {
  readonly dateRange?: { readonly start_date?: string; readonly end_date?: string }
  /** Under a category filter only its subcategories make sense, so the scope switch goes. */
  readonly categoryFilter: string | null
}

export default function SpendingTrendsCard({ dateRange, categoryFilter }: SpendingTrendsCardProps) {
  const [scope, setScope] = useState<'categories' | 'subcategories'>('categories')
  const [controlsSlot, setControlsSlot] = useState<HTMLDivElement | null>(null)
  const shown = categoryFilter ? 'subcategories' : scope

  return (
    <div className="ledger-panel min-w-0 space-y-tile p-panel">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-panel-title text-foreground">Spending trends</h3>
          <p className="mt-1 text-xs text-muted-foreground">{DESCRIPTIONS[shown]}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {!categoryFilter && (
            <ViewSwitch options={SCOPES} value={scope} onChange={setScope} label="Trend of" />
          )}
          {/* The chosen view puts its own chart switch and export here. */}
          <div ref={setControlsSlot} className="flex items-center justify-end gap-2" />
        </div>
      </div>
      {shown === 'categories' ? (
        <MultiCategoryTimeAnalysis dateRange={dateRange} controlsSlot={controlsSlot} />
      ) : (
        <EnhancedSubcategoryAnalysis
          key={categoryFilter ?? 'all'}
          dateRange={dateRange}
          categoryFilter={categoryFilter}
          controlsSlot={controlsSlot}
        />
      )}
    </div>
  )
}

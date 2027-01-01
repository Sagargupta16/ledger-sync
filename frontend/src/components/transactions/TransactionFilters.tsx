import { useState, useCallback, useEffect, useEffectEvent, useRef, type ReactNode } from 'react'
import { Search, Filter, X, Sparkles } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { Button, Input } from '@/components/ui'
import { DISCLOSURE_TRANSITION } from '@/constants/animations'
import { useDebounce } from '@/hooks/useDebounce'
import { useIsMobile } from '@/hooks/useIsMobile'
import { cn } from '@/lib/cn'
import type { TagFacet } from '@/services/api/transactions'

import ActiveFilterChips from './ActiveFilterChips'
import AdvancedFilterFields from './AdvancedFilterFields'
import FilterSheet from './FilterSheet'
import SmartSearchToggle from './SmartSearchToggle'

interface TransactionFiltersProps {
  onFilterChange: (filters: FilterValues) => void
  categories: string[]
  /**
   * Transfer routing labels, shown in their own `<optgroup>` below the real
   * categories. Separate because there is one label per account pair, so on a
   * mature ledger they outnumber real categories roughly 7 to 1.
   */
  transferCategories?: string[]
  accounts: string[]
  /**
   * Seeds the internal filter state on mount. The parent re-seeds by
   * remounting this component via a `key` change (saved-view apply).
   */
  initialValues?: FilterValues
  tagOptions?: TagFacet[]
  /** Rendered in the search-bar row between the input and the Filters toggle. */
  savedViewsSlot?: ReactNode
  /** Search box ranks by meaning (semantic search) instead of matching words. */
  smartSearch?: boolean
  /** Shows the Smart search toggle when set. */
  onSmartSearchChange?: (enabled: boolean) => void
  /** Name of the saved view the current filters came from. */
  viewName?: string
  /** Matching rows, shown on the phone sheet's closing button. */
  resultCount?: number
}

export interface FilterValues {
  query?: string
  category?: string
  account?: string
  type?: string
  tag?: string
  start_date?: string
  end_date?: string
  min_amount?: number
  max_amount?: number
}

export default function TransactionFilters({
  onFilterChange,
  categories,
  transferCategories = [],
  accounts,
  initialValues,
  tagOptions = [],
  savedViewsSlot,
  smartSearch = false,
  onSmartSearchChange,
  viewName,
  resultCount,
}: Readonly<TransactionFiltersProps>) {
  const [filters, setFilters] = useState<FilterValues>(initialValues ?? {})
  const [searchQuery, setSearchQuery] = useState(initialValues?.query ?? '')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const isFirstRender = useRef(true)
  const isMobile = useIsMobile()

  // Debounce search query
  const debouncedSearchQuery = useDebounce(searchQuery, 300)

  // Apply the debounced query to the filter set. This is an Effect Event
  // (React 19.2): it always reads the LATEST filters/onFilterChange without
  // making them effect dependencies, so the effect re-runs only when the
  // debounced query changes -- and never sees a stale filters snapshot. This
  // replaces the old onFilterChangeRef shim + exhaustive-deps suppression.
  const applyDebouncedQuery = useEffectEvent((query: string) => {
    const newFilters = { ...filters, query: query || undefined }
    setFilters(newFilters)
    // Notify the parent after the state update (not inside a setter) to avoid
    // "Cannot update a component while rendering a different component".
    onFilterChange(newFilters)
  })

  // React only to debounced query changes; skip the initial mount so we don't
  // emit an empty-query filter before the user has typed.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    applyDebouncedQuery(debouncedSearchQuery)
  }, [debouncedSearchQuery])

  const handleFilterChange = useCallback((key: keyof FilterValues, value: string | number | undefined) => {
    if (key === 'query') {
      setSearchQuery(value as string || '')
      return
    }
    const newFilters = { ...filters, [key]: value === '' ? undefined : value }
    setFilters(newFilters)
    onFilterChange(newFilters)
  }, [filters, onFilterChange])

  const clearFilters = useCallback(() => {
    setFilters({})
    setSearchQuery('')
    onFilterChange({})
  }, [onFilterChange])

  const hasActiveFilters = Object.values(filters).some((v) => v !== undefined && v !== '') || searchQuery !== ''
  // Count only the advanced (non-query) filters so the badge tells the user
  // what's still applied while the panel is collapsed. The search query is
  // already visible in the input above, so it's excluded.
  const advancedFilterCount = Object.entries(filters).filter(
    ([key, value]) => key !== 'query' && value !== undefined && value !== '',
  ).length

  const fields = (
    <AdvancedFilterFields
      filters={filters}
      onChange={handleFilterChange}
      categories={categories}
      transferCategories={transferCategories}
      accounts={accounts}
      tagOptions={tagOptions}
    />
  )

  return (
    <motion.div layout className="relative space-y-tile">
      {/* Search Bar */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="min-w-[12rem] flex-1 max-sm:basis-full">
            <Input
              type="text"
              placeholder={smartSearch
                ? 'Describe it, e.g. coffee with friends'
                : 'Search transactions'}
              value={searchQuery}
              onChange={(e) => handleFilterChange('query', e.target.value)}
              icon={smartSearch ? <Sparkles className="size-4" /> : <Search className="size-4" />}
              className="lg:pointer-fine:min-h-9"
              aria-label={smartSearch ? 'Smart search transactions by meaning' : 'Search transactions'}
            />
          </div>
          {onSmartSearchChange && (
            <SmartSearchToggle pressed={smartSearch} onChange={onSmartSearchChange} />
          )}
          {savedViewsSlot}
          <Button
            type="button"
            variant={showAdvanced ? 'selected' : 'secondary'}
            size="md"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="px-4"
            aria-expanded={showAdvanced}
            aria-controls="advanced-filters"
            aria-label={showAdvanced ? 'Hide filters' : 'Show filters'}
          >
            <Filter className="w-4 h-4" aria-hidden="true" />
            <span className="text-sm font-medium">Filters</span>
            {!showAdvanced && advancedFilterCount > 0 && (
              <span
                className="ml-0.5 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-app-blue/20 text-app-blue text-xs font-semibold tabular-nums"
                aria-label={`${advancedFilterCount} active filters`}
              >
                {advancedFilterCount}
              </span>
            )}
          </Button>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={clearFilters}
              className={cn('px-3 text-app-red hover:bg-app-red/10 hover:text-app-red lg:min-h-10', (advancedFilterCount > 0 || viewName) && 'max-sm:hidden')}
              aria-label="Clear all filters"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span className="text-sm font-medium">Clear</span>
            </Button>
          )}
        </div>

      <ActiveFilterChips
        filters={filters}
        viewName={viewName}
        onRemove={(key) => handleFilterChange(key, undefined)}
        onClear={clearFilters}
      />

      {isMobile && showAdvanced && (
        <FilterSheet resultCount={resultCount} onClose={() => setShowAdvanced(false)}>
          {fields}
        </FilterSheet>
      )}

      {/* Advanced Filters */}
      <AnimatePresence mode="popLayout">
        {!isMobile && showAdvanced && (
          <motion.div
            id="advanced-filters"
            {...DISCLOSURE_TRANSITION}
            // On a phone the Clear button can wrap the search row, which moves this
            // panel and resizes the `layout` wrapper around it. Anything else that can
            // resize this row or the panel while it is open must also change this value,
            // or a #main-content scroll leaves the measured box stale and the wrapper misdraws it.
            layoutDependency={`${hasActiveFilters} ${advancedFilterCount} ${viewName}`}
            // Capped and scrollable: the filter bar is a sticky toolbar, so an
            // uncapped panel would pin over the whole table on a short window.
            className="ledger-panel max-h-[45dvh] space-y-tile overflow-y-auto overscroll-contain p-panel"
            role="region"
            aria-label="Advanced filters"
          >
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Filter className="size-4 text-muted-foreground" aria-hidden="true" />
              Advanced Filters
            </h3>

            {fields}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

import { Fragment, useEffect, useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import { useCategoryBreakdown } from '@/hooks/api/useAnalytics'
import { useCurrencyKey } from '@/hooks/useCurrencyKey'
import { usePaletteSnapshot } from '@/hooks/usePaletteSnapshot'
import { calculationsApi } from '@/services/api/calculations'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import { CHART_COLORS } from '@/constants/chartColors'
import EmptyState from '@/components/shared/EmptyState'
import ErrorState from '@/components/shared/ErrorState'
import LoadingSkeleton, { ChartSkeleton, SkeletonStatus } from '@/components/shared/LoadingSkeleton'
import SplitBar from '@/components/shared/SplitBar'
import { cumulativeShareCutoff } from '@/lib/distribution'

import CategoryBreakdownRow from './CategoryBreakdownRow'
import { buildCategories, monthlyAvgLabel, trailingMonthKeys } from './categoryBreakdownUtils'

interface CategoryBreakdownProps {
  readonly transactionType: 'income' | 'expense'
  readonly dateRange?: { start_date?: string | null; end_date?: string | null }
  readonly headerTitle: string
  readonly colorMap?: Record<string, string>
  readonly defaultColors?: readonly string[]
  readonly emptyIcon: LucideIcon
  readonly emptyTitle: string
  readonly emptyDescription: string
  readonly emptyActionLabel?: string
  readonly emptyActionHref?: string
  /**
   * When set, only this category is rendered (others hidden) and the
   * row is auto-expanded to show subcategories. Used by deep-link flows
   * like ``/spending?category=Food`` where the user wants to drill into
   * a single category's composition without seeing the full breakdown.
   */
  readonly categoryFilter?: string | null
  /** Icon per category name; `fallbackIcon` covers the rest. Without either a row shows a colour dot. */
  readonly icons?: Readonly<Record<string, LucideIcon>>
  readonly fallbackIcon?: LucideIcon
  /** Adds an arrow to each row that opens the category's transactions. */
  readonly onOpenCategory?: (name: string) => void
  /** Draws no card or title of its own, inside a card that has them. */
  readonly bare?: boolean
}

/** Share of spending, in percent, above the divider in the expense list. */
const VITAL_SHARE = 80

export default function CategoryBreakdown({
  transactionType,
  dateRange,
  headerTitle,
  colorMap,
  defaultColors = CHART_COLORS,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  emptyActionHref,
  categoryFilter,
  icons,
  fallbackIcon,
  onOpenCategory,
  bare = false,
}: CategoryBreakdownProps) {
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null)

  const { data: categoryData, isLoading, isError, refetch } = useCategoryBreakdown({
    transaction_type: transactionType,
    start_date: dateRange?.start_date ?? undefined,
    end_date: dateRange?.end_date ?? undefined,
  })

  // Per-category 12-month sparkline series, aggregated server-side over a
  // trailing-12-month window. The client computes the month keys (local
  // calendar) and the backend buckets into exactly those, so the window lines
  // up with tx.date regardless of timezone -- no full-ledger fetch.
  const monthKeys = useMemo(() => trailingMonthKeys(12), [])
  const {
    data: historyByCategory,
    isError: isHistoryError,
    refetch: refetchHistory,
  } = useQuery({
    queryKey: ['category-monthly-history', transactionType, monthKeys],
    queryFn: async () =>
      (await calculationsApi.getCategoryMonthlyHistory(monthKeys, transactionType)).data,
    staleTime: Infinity,
  })

  const monthlyHistoryByCategory = useMemo(
    () => new Map(Object.entries(historyByCategory ?? {})),
    [historyByCategory],
  )

  // Theme-scoped copies of the in-place palettes, so rows re-colour on a toggle.
  const themedColorMap = usePaletteSnapshot(colorMap)
  const themedDefaultColors = usePaletteSnapshot(defaultColors)
  const { categories } = useMemo(
    () => buildCategories(categoryData, themedColorMap, themedDefaultColors, monthlyHistoryByCategory, categoryFilter),
    [categoryData, themedColorMap, themedDefaultColors, monthlyHistoryByCategory, categoryFilter],
  )

  // Per-category monthly-average label, derived from the trailing 12-month
  // series already on each row. `null` where there is nothing to average, so the
  // clause is dropped rather than printed as a zero. The label carries its own
  // divisor -- see `monthlyAvgLabel`.
  const currencyKey = useCurrencyKey()
  const avgLabelByName = useMemo(() => {
    void currencyKey // formatCurrency reads the display currency at call time, so a switch rebuilds the labels
    return new Map(categories.map((cat) => [cat.name, monthlyAvgLabel(cat.monthlyHistory, formatCurrency)]))
  }, [categories, currencyKey])
  // The header total follows the rows on screen, so a category filter does not
  // print the sum of the categories it hides.
  const shownTotal = categories.reduce((sum, cat) => sum + cat.total, 0)

  // Where the few categories that make up most of the spending end; nothing to
  // split when a filter leaves one row or every category is needed.
  const vitalCount = transactionType === 'expense'
    ? cumulativeShareCutoff(categories.map((cat) => cat.total), shownTotal, VITAL_SHARE).count
    : 0
  const dividerAfter = vitalCount < categories.length ? vitalCount : 0

  // Auto-expand when a single category is rendered (deep-link drill-down).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing local UI state to a URL-derived prop
    if (categoryFilter) setExpandedCategory(categoryFilter)
  }, [categoryFilter])

  const toggleExpand = (name: string) => {
    setExpandedCategory((prev) => (prev === name ? null : name))
  }

  if (isLoading) {
    return bare ? (
      <SkeletonStatus>
        <LoadingSkeleton className="h-80 w-full" />
      </SkeletonStatus>
    ) : <ChartSkeleton height="h-80" />
  }

  const shell = bare ? undefined : 'ledger-panel p-panel'

  if (isError || isHistoryError) {
    return (
      <ErrorState
        variant={bare ? 'compact' : 'card'}
        title={`Unable to load ${headerTitle}`}
        message="Your category totals couldn't be loaded. Try again to see the breakdown."
        onRetry={() => {
          if (isError) void refetch()
          if (isHistoryError) void refetchHistory()
        }}
      />
    )
  }

  if (categories.length === 0) {
    return (
      <div className={shell}>
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          actionLabel={emptyActionLabel}
          actionHref={emptyActionHref}
          variant="chart"
        />
      </div>
    )
  }

  return (
    <div className={shell}>
      {/* Header */}
      <div className="mb-4">
        {!bare && <h3 className="text-panel-title text-foreground">{headerTitle}</h3>}
        <p className="mt-1 text-xs text-muted-foreground">
          {categories.length} {categories.length === 1 ? 'category' : 'categories'} &middot; {formatCurrency(shownTotal)} total
        </p>
      </div>

      {/* Expense Analysis draws the same shares as a map in the same card. */}
      {transactionType === 'income' && (
        <SplitBar
          className="mb-4"
          parts={categories.map((cat) => ({ label: cat.name, value: cat.total, fill: cat.color }))}
          ariaLabel={`${headerTitle} by share: ${categories.map((cat) => `${cat.name} ${formatPercent(cat.percent)}`).join(', ')}`}
        />
      )}

      {/* Category rows */}
      <div className="space-y-1">
        {categories.map((cat, index) => (
          <Fragment key={cat.name}>
            <CategoryBreakdownRow
              category={cat}
              avgLabel={avgLabelByName.get(cat.name) ?? null}
              icon={icons?.[cat.name] ?? fallbackIcon}
              expanded={expandedCategory === cat.name}
              onToggle={() => toggleExpand(cat.name)}
              onOpen={onOpenCategory && (() => onOpenCategory(cat.name))}
            />
            {index + 1 === dividerAfter && (
              <motion.p layout="position" className="flex items-center gap-3 py-1.5 text-center text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                <span>
                  {dividerAfter === 1 ? 'This category makes' : `These ${dividerAfter} of ${categories.length} categories make`} up{' '}
                  <span className="font-medium text-foreground">{VITAL_SHARE}% of spending</span>
                </span>
              </motion.p>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  )
}

import { useMemo } from 'react'

import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  Briefcase,
  DollarSign,
  PiggyBank,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

import CategoryBreakdown from '@/components/analytics/CategoryBreakdown'
import ErrorState from '@/components/shared/ErrorState'
import { ChartSkeleton } from '@/components/shared/LoadingSkeleton'
import { useCategoryBreakdown } from '@/hooks/api/useAnalytics'
import { trailingMonthKeys } from '@/components/analytics/categoryBreakdownUtils'
import { INCOME_CATEGORY_COLORS } from '@/lib/preferencesUtils'
import { calculationsApi } from '@/services/api/calculations'

/**
 * Category -> icon. Cosmetic only (unmatched keys fall back to DollarSign), but
 * the keys still have to match reality: real exports carry "Refunds &
 * Cashbacks" (PLURAL), so the singular key alone showed the generic icon for
 * every cashback and refund row. Both spellings are mapped.
 */
const INCOME_CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Employment Income': Briefcase,
  'Investment Income': TrendingUp,
  'Refund & Cashbacks': Wallet,
  'Refunds & Cashbacks': Wallet,
  'One-time Income': PiggyBank,
  'Other Income': DollarSign,
  'Business/Self Employment Income': Activity,
}

interface IncomeSourcesSectionProps {
  readonly dateRange: {
    readonly start_date?: string | null
    readonly end_date?: string | null
  }
  /** The one source the page is filtered to. */
  readonly categoryFilter: string | null
  readonly onSelectCategory: (name: string) => void
}

export default function IncomeSourcesSection({ dateRange, categoryFilter, onSelectCategory }: IncomeSourcesSectionProps) {
  const categoryQuery = useCategoryBreakdown({
    transaction_type: 'income',
    start_date: dateRange.start_date ?? undefined,
    end_date: dateRange.end_date ?? undefined,
  })
  const monthKeys = useMemo(() => trailingMonthKeys(12), [])
  const historyQuery = useQuery({
    queryKey: ['category-monthly-history', 'income', monthKeys],
    queryFn: async () =>
      (await calculationsApi.getCategoryMonthlyHistory(monthKeys, 'income')).data,
    staleTime: Infinity,
  })

  const retry = () => {
    const retries: Array<Promise<unknown>> = []
    if (categoryQuery.isError) retries.push(categoryQuery.refetch())
    if (historyQuery.isError) retries.push(historyQuery.refetch())
    void Promise.all(retries)
  }

  if (categoryQuery.isError || historyQuery.isError) {
    return (
      <ErrorState
        variant="card"
        title="Could not load income sources"
        message="The income source breakdown could not be loaded. Try the request again."
        onRetry={retry}
      />
    )
  }

  if (categoryQuery.isLoading || historyQuery.isLoading) {
    return <ChartSkeleton height="h-80" />
  }

  return (
    <CategoryBreakdown
      transactionType="income"
      dateRange={dateRange}
      headerTitle="Income Sources"
      colorMap={INCOME_CATEGORY_COLORS}
      categoryFilter={categoryFilter}
      icons={INCOME_CATEGORY_ICONS}
      fallbackIcon={DollarSign}
      onOpenCategory={onSelectCategory}
      emptyIcon={Wallet}
      // Only missing rows or the date range can empty this list; the Settings
      // income classification cannot, so it is not offered as the fix.
      emptyTitle="No income data available"
      emptyDescription="Start by uploading your transaction data to see income by category. Already uploaded? Widen the selected date range."
      emptyActionLabel="Upload Data"
      emptyActionHref="/upload"
    />
  )
}

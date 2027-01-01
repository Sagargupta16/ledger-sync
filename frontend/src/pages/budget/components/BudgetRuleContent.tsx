import { motion } from 'motion/react'
import { AlertTriangle } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import LoadingSkeleton from '@/components/shared/LoadingSkeleton'
import { fadeUpItem, staggerContainer } from '@/constants/animations'
import type { SpendingRuleResponse } from '@/services/api/analyticsV2'

import { BUCKET_ORDER } from '../bucketMeta'
import { BucketCard } from './BucketCard'
import { IncomeSplitCard } from './IncomeSplitCard'

/**
 * The 50/30/20 split for the selected period: the income split, then
 * a card per bucket with its categories. See `BudgetPage` for the bucket model.
 */
export function BudgetRuleBody({
  isLoading,
  data,
}: {
  readonly isLoading: boolean
  readonly data: SpendingRuleResponse | undefined
}) {
  if (isLoading || !data) {
    return (
      <div className="space-y-tile">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-tile">
          <LoadingSkeleton className="h-52" />
          <LoadingSkeleton className="h-52" />
          <LoadingSkeleton className="h-52" />
        </div>
        <LoadingSkeleton className="h-96" />
      </div>
    )
  }
  // Defensive: some upstream (demo adapter, cached wrong shape, etc.) could
  // feed us an object without the expected keys. Fail soft rather than crash.
  if (!data.period || !data.buckets) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Unexpected response shape"
        description="The budget rule endpoint returned data in an unexpected format. Try refreshing the page."
        variant="card"
      />
    )
  }
  return <BudgetRuleContent data={data} />
}

function BudgetRuleContent({ data }: { readonly data: SpendingRuleResponse }) {
  const hasIncome = data.income_total > 0

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-tile"
    >
      <motion.div variants={fadeUpItem}>
        <IncomeSplitCard data={data} />
      </motion.div>

      {!hasIncome && (
        <motion.div variants={fadeUpItem}>
          <EmptyState
            icon={AlertTriangle}
            title="No income in this period"
            description="The 50/30/20 rule is computed as a percentage of income. Widen the date range or add income transactions."
            variant="card"
          />
        </motion.div>
      )}

      <motion.div variants={fadeUpItem} className="grid grid-cols-1 gap-tile lg:grid-cols-3">
        {BUCKET_ORDER.map((bucket) => (
          <BucketCard
            key={bucket}
            bucket={bucket}
            figures={data.buckets[bucket]}
            rows={data.categories.filter((row) => row.bucket === bucket)}
            months={data.period.months}
            hasIncome={hasIncome}
          />
        ))}
      </motion.div>
    </motion.div>
  )
}

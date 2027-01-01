import { Database, FileClock } from 'lucide-react'
import { motion } from 'motion/react'

import MetricCard from '@/components/shared/MetricCard'
import { staggerFast, fadeUpItem } from '@/constants/animations'
import { getActiveLocale } from '@/lib/formatters'

import type { FreshnessAssessment } from '../types'

interface HealthMetricGridProps {
  readonly freshness: FreshnessAssessment
  readonly transactionCount: number
  readonly lastImportFileName: string | null
}

function lastImportLabel(daysSince: number | null): string {
  if (daysSince === null) return 'Never'
  if (daysSince === 0) return 'Today'
  return daysSince === 1 ? '1 day' : `${daysSince.toLocaleString(getActiveLocale())} days`
}

/** What the coverage banner above does not say: the last upload and the row count. */
export default function HealthMetricGrid({
  freshness,
  transactionCount,
  lastImportFileName,
}: HealthMetricGridProps) {
  const daysSince = freshness.daysSinceImport

  return (
    <motion.div
      variants={staggerFast}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-2 gap-tile"
    >
      <motion.div variants={fadeUpItem}>
        <MetricCard hero
          title="Last import"
          value={lastImportLabel(daysSince)}
          icon={FileClock}
          color={daysSince === null ? 'red' : 'blue'}
          subtitle={lastImportFileName ?? 'No file on record'}
          titleInfo="Days since an upload last changed your ledger."
        />
      </motion.div>
      <motion.div variants={fadeUpItem}>
        <MetricCard
          title="Transactions stored"
          value={transactionCount.toLocaleString(getActiveLocale())}
          icon={Database}
          color="teal"
        />
      </motion.div>
    </motion.div>
  )
}

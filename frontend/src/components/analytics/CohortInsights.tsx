import { motion } from 'motion/react'
import { TrendingDown, TrendingUp } from 'lucide-react'

import { formatCurrencyShort, formatPercent } from '@/lib/formatters'

interface Bucket {
  readonly name: string
  readonly amount: number
  /** Distance from the mean of the buckets with spend, as a fraction of it. */
  readonly delta: number
}

interface CohortInsightsProps {
  /** "Day", "Date" or "Month". */
  readonly noun: string
  readonly peak: Bucket
  readonly dip: Bucket
}

/** The highest and lowest bucket under the Spending patterns chart. */
export default function CohortInsights({ noun, peak, dip }: CohortInsightsProps) {
  const cells = [
    { label: `Peak ${noun}`, Icon: TrendingUp, color: 'text-app-teal', bucket: peak },
    { label: `Quietest ${noun}`, Icon: TrendingDown, color: 'text-app-blue', bucket: dip },
  ]
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="mt-4 grid grid-cols-1 divide-y divide-[var(--hairline-1)] border-t border-[var(--hairline-1)] sm:grid-cols-2 sm:divide-x sm:divide-y-0"
    >
      {cells.map(({ label, Icon, color, bucket }) => (
        <div key={label} className="flex items-start gap-2.5 py-3 sm:px-4 sm:first:pl-0">
          <Icon className={`mt-0.5 size-4 shrink-0 ${color}`} aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-text-tertiary">{label}</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              <span className={color}>{bucket.name}</span>
              <span className="text-xs font-normal text-text-tertiary">
                {' '}· {formatCurrencyShort(bucket.amount)}
                {Math.abs(bucket.delta) > 0.05 && (
                  <> ({formatPercent(Math.abs(bucket.delta) * 100, false, 0)} {bucket.delta > 0 ? 'above' : 'below'} avg)</>
                )}
              </span>
            </p>
          </div>
        </div>
      ))}
    </motion.div>
  )
}

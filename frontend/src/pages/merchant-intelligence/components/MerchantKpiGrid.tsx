import { Crown, Receipt, Repeat, Store, Target } from 'lucide-react'

import MetricCard from '@/components/shared/MetricCard'
import { formatCurrency, formatPercent, getActiveLocale } from '@/lib/formatters'

import { toLabelKind } from '../merchantUtils'
import type { MerchantRow, MerchantStats } from '../types'
import { ROW_LIMIT } from '../useMerchantIntel'

interface MerchantKpiGridProps {
  readonly stats: MerchantStats
  readonly isLoading: boolean
  readonly threshold: number
  /** The filters left nothing, which is not the same as having no payees. */
  readonly noMatch: boolean
  /** The rollup returned as many payees as one request can carry. */
  readonly capped: boolean
}

/** "Uber" vs "Home (note)" -- never present a note as a confirmed payee. */
function labelWithKind(row: MerchantRow): string {
  const kind = toLabelKind(row.label_kind)
  if (kind === 'descriptor') return `${row.merchant} (note)`
  return row.merchant
}

/**
 * KPI strip for merchant intelligence.
 *
 * Every card carries a comparator, not a bare number: the count is qualified by
 * how many payments it covers, the top merchant by its share of tracked spend,
 * the average ticket by the median so a single outlier payer is visible, and
 * concentration by how many merchants the threshold actually took.
 */
export default function MerchantKpiGrid({
  stats,
  isLoading,
  threshold,
  noMatch,
  capped,
}: MerchantKpiGridProps) {
  const {
    merchantCount,
    trackedPayments,
    trackedSpend,
    topBySpend,
    topByFrequency,
    avgTicket,
    medianMerchantTicket,
    topShare,
    vitalFewCount,
    vitalFewShare,
  } = stats

  const none = noMatch ? 'No match' : 'None yet'
  const emptyHint = noMatch ? 'No payee matches these filters' : 'Notes are what identify a payee'
  const noData = noMatch ? 'No match' : 'No data'
  const concentration = merchantCount > 0 ? `${vitalFewCount} of ${merchantCount}` : noData

  return (
    <div className="grid grid-cols-1 gap-tile min-[360px]:grid-cols-2 lg:grid-cols-5 min-[360px]:max-lg:[&>:last-child]:col-span-2">
      <MetricCard hero
        title={capped ? `Top ${ROW_LIMIT} payees` : 'Payees Tracked'}
        value={merchantCount}
        icon={Store}
        color="blue"
        isLoading={isLoading}
        subtitle={
          merchantCount > 0
            ? `${trackedPayments.toLocaleString(getActiveLocale())} payments, ${formatCurrency(trackedSpend)}`
            : emptyHint
        }
      />
      {/* Payee NAMES go in the subtitle, never the value slot: MetricCard runs
          its value through a count-up that parses embedded digits, so a free-text
          label like "Rent - Flat (1B Hyd)" would render "Rent - Flat (0B Hyd)"
          mid-animation -- a payee that never existed. The value slot gets the
          figure the count-up is meant for. */}
      <MetricCard
        title="Biggest Payee"
        value={topBySpend ? formatCurrency(topBySpend.total_spent) : none}
        icon={Crown}
        color="orange"
        isLoading={isLoading}
        subtitle={
          topBySpend
            ? `${labelWithKind(topBySpend)}, ${formatPercent(topShare)} of tracked spend`
            : emptyHint
        }
        titleInfo="Largest total spend across all payments that share this label."
      />
      <MetricCard
        title="Most Frequent"
        value={
          topByFrequency ? `${topByFrequency.transaction_count.toLocaleString(getActiveLocale())} payments` : none
        }
        icon={Repeat}
        color="teal"
        isLoading={isLoading}
        subtitle={
          topByFrequency
            ? `${labelWithKind(topByFrequency)}, avg ${formatCurrency(topByFrequency.avg_transaction)}`
            : emptyHint
        }
        titleInfo="Most payments, which is not always the most expensive payee."
      />
      <MetricCard
        title="Avg Payment"
        value={noMatch ? 'No match' : formatCurrency(avgTicket)}
        icon={Receipt}
        color="purple"
        isLoading={isLoading}
        subtitle={noMatch ? emptyHint : `Median payee avg ${formatCurrency(medianMerchantTicket)}`}
        titleInfo="Tracked spend divided by tracked payments. The median beside it shows how skewed the mix is."
      />
      <MetricCard
        title="Concentration"
        value={concentration}
        icon={Target}
        color="red"
        isLoading={isLoading}
        subtitle={
          merchantCount > 0
            ? `${merchantCount === 1 ? 'payee reaches' : 'payees reach'} ${formatPercent(vitalFewShare)} of spend (target ${threshold}%)`
            : undefined
        }
        titleInfo={`How few payees it takes to cover ${threshold}% of tracked spend. Fewer means more concentrated.`}
      />
    </div>
  )
}

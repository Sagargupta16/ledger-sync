import BillsTimeline from '@/components/shared/BillsTimeline'
import { ROUTES } from '@/constants'
import { useWeeklyRecap } from '@/hooks/api/useWeeklyRecap'
import { formatCurrencyCompact } from '@/lib/formatters'

import Tile from './Tile'

/** Recurring bills of the next seven days. Card statement dues are not in this read. */
export default function BillsTile({ index, className }: Readonly<{ index: number; className?: string }>) {
  const query = useWeeklyRecap()
  const bills = query.data?.bills

  return (
    <Tile
      title="Recurring bills"
      to={ROUTES.SUBSCRIPTIONS}
      period={bills && bills.items.length > 0 ? `${formatCurrencyCompact(bills.total)} in the next 7 days` : 'Next 7 days'}
      index={index}
      className={className}
      isLoading={query.isLoading}
      isError={query.isError && !bills}
      onRetry={() => void query.refetch()}
    >
      {bills && (
        <BillsTimeline
          start={bills.window_start}
          end={bills.window_end}
          bills={bills.items.map((item) => ({
            key: String(item.id),
            name: item.occurrences > 1 ? `${item.name} (${item.occurrences} times)` : item.name,
            date: item.due_date,
            amount: item.total,
          }))}
        />
      )}
    </Tile>
  )
}

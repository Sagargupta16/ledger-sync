import Sparkline from '@/components/shared/Sparkline'
import { ROUTES } from '@/constants'
import { colors } from '@/constants/colors'
import { cn } from '@/lib/cn'
import { formatCurrencyCompact, formatPercent } from '@/lib/formatters'
import { useNetWorth } from '@/pages/net-worth/useNetWorth'

import Tile from './Tile'

/** Net worth today with its month-end line, from the Net Worth page's own hook. */
export default function NetWorthTile({ index, className }: Readonly<{ index: number; className?: string }>) {
  const {
    isLoading, isError, retry, netWorth, netWorthSparkline, netWorthMoMChange, netWorthMoMLabel,
  } = useNetWorth()

  return (
    <Tile title="Net worth" to={ROUTES.NET_WORTH} index={index} className={className} isLoading={isLoading} isError={isError} onRetry={retry}>
      <p className={cn('ledger-figure text-2xl font-semibold tracking-tight', netWorth < 0 ? 'text-app-red' : 'text-foreground')}>
        {formatCurrencyCompact(netWorth)}
      </p>
      {netWorthMoMChange != null && (
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
          <span className={netWorthMoMChange < 0 ? 'text-app-red' : 'text-app-green'}>{formatPercent(netWorthMoMChange, true)}</span>
          {' '}{netWorthMoMLabel}
        </p>
      )}
      <div className="mt-auto pt-4">
        <Sparkline data={netWorthSparkline} color={colors.app.blue} height={56} ariaLabel="Net worth at each month end" />
      </div>
    </Tile>
  )
}

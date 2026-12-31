import CircularProgress from '@/components/shared/CircularProgress'
import { ROUTES } from '@/constants'
import { colors } from '@/constants/colors'
import { formatCurrencyCompact } from '@/lib/formatters'
import { savingsRatePercentFromNet } from '@/lib/savingsRate'
import type { TotalsData } from '@/services/api/calculations'

import Tile from './Tile'

/** Share of the period's income that was kept, as a ring. */
export default function SavedTile({ totals, period, settling, index, className }: Readonly<{
  totals: TotalsData | undefined
  period: string
  settling: boolean
  index: number
  className?: string
}>) {
  const net = totals?.net_savings ?? 0
  const rate = savingsRatePercentFromNet(net, totals?.total_income ?? 0)
  const overspent = net < 0

  return (
    <Tile title="Saved" to={ROUTES.INCOME_EXPENSE_FLOW} period={period} index={index} className={className} settling={settling}>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 pt-1">
        <div className="relative flex items-center justify-center">
          <CircularProgress
            progress={Math.abs(rate ?? 0)}
            color={overspent ? colors.app.red : colors.app.green}
            size={116}
            strokeWidth={10}
          />
          <span className="absolute text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {rate === null ? '--' : `${Math.round(rate)}%`}
          </span>
        </div>
        <p className="text-center text-xs leading-5 text-muted-foreground">
          {rate === null && 'No income in this period. '}
          {(rate !== null || net !== 0) && (
            <>
              <span className={overspent ? 'font-medium text-app-red' : 'font-medium text-foreground'}>
                {formatCurrencyCompact(Math.abs(net))}
              </span>
              {overspent ? ' overspent' : ' kept'}
            </>
          )}
        </p>
      </div>
    </Tile>
  )
}

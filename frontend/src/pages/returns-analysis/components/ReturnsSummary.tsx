import { ArrowDownLeft, ArrowUpRight, ListChecks, TrendingDown, TrendingUp } from 'lucide-react'

import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { colors } from '@/constants/colors'
import { formatCurrency, formatCurrencyShort } from '@/lib/formatters'

interface ReturnsSummaryProps {
  readonly netProfitLoss: number
  readonly totalIncome: number
  readonly totalExpenses: number
  /** Realised investment income/cost events in the window. A count, not a rate. */
  readonly realisedEventCount: number
}

export default function ReturnsSummary({
  netProfitLoss,
  totalIncome,
  totalExpenses,
  realisedEventCount,
}: ReturnsSummaryProps) {
  // "CAGR" and "Monthly ROI" used to sit in the first two slots. Both were
  // derived from monthly TOTAL INCOME (salary), not from investments, and the
  // monthly figure was that annual rate converted to a monthly equivalent. On
  // the default FY window the pair rendered -99.99% and -54.23%, which reads as
  // "your portfolio lost nearly everything". A return needs a market value the
  // statements never carry, so the row now holds only booked cash facts.
  const gained = netProfitLoss >= 0
  return (
    <StatTiles label="Returns summary">
      <StatTile
        tone="ink"
        label="Net Investment P&L"
        value={`${gained ? '+' : ''}${formatCurrency(netProfitLoss)}`}
        valueClass={gained ? 'text-app-green' : 'text-app-red'}
        icon={gained ? <TrendingUp /> : <TrendingDown />}
        color={gained ? colors.app.green : colors.app.red}
      />
      <StatTile index={1} label="Realised Income" value={formatCurrencyShort(totalIncome)} icon={<ArrowDownLeft />} color={colors.app.green} />
      <StatTile index={2} label="Realised Costs" value={formatCurrencyShort(totalExpenses)} icon={<ArrowUpRight />} color={colors.app.red} />
      <StatTile index={3} label="Booked Events" value={String(realisedEventCount)} icon={<ListChecks />} color={colors.app.blue} />
    </StatTiles>
  )
}

import { ArrowDownLeft, ArrowUpRight, ListChecks, Minus, TrendingDown, TrendingUp } from 'lucide-react'

import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { colors } from '@/constants/colors'
import { formatCurrency, getActiveLocale } from '@/lib/formatters'

/** How the headline reads: a gain, a loss, or nothing booked either way. */
function netTone(net: number) {
  if (net > 0) return { sign: '+', valueClass: 'text-app-green', icon: <TrendingUp />, color: colors.app.green }
  if (net < 0) return { sign: '', valueClass: 'text-app-red', icon: <TrendingDown />, color: colors.app.red }
  return { sign: '', valueClass: 'text-foreground', icon: <Minus />, color: colors.text.tertiary }
}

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
  const tone = netTone(netProfitLoss)
  return (
    <StatTiles label="Returns summary">
      <StatTile
        tone="ink"
        label="Net Investment P&L"
        value={`${tone.sign}${formatCurrency(netProfitLoss)}`}
        valueClass={tone.valueClass}
        icon={tone.icon}
        color={tone.color}
      />
      <StatTile index={1} label="Realised Income" value={formatCurrency(totalIncome)} icon={<ArrowDownLeft />} color={colors.app.green} />
      <StatTile index={2} label="Realised Costs" value={formatCurrency(totalExpenses)} icon={<ArrowUpRight />} color={colors.app.red} />
      <StatTile index={3} label="Booked Events" value={realisedEventCount.toLocaleString(getActiveLocale())} icon={<ListChecks />} color={colors.app.blue} />
    </StatTiles>
  )
}

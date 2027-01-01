import { Calculator, CalendarRange, Percent, TrendingUp } from 'lucide-react'

import { CardGridSkeleton } from '@/components/shared/LoadingSkeleton'
import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { colors } from '@/constants/colors'
import { formatCurrency, getActiveLocale } from '@/lib/formatters'

interface OverviewCardsProps {
  isLoading: boolean
  currentBalance: number
  primaryAccountName: string | null
  detectedMonthlySIP: number
  transactionCount: number
  totalHistoricalInvested: number
  /** Months spanned by the contribution history. A duration, not a return. */
  investmentDurationYears: number
}

export function OverviewCards(props: Readonly<OverviewCardsProps>) {
  const {
    isLoading,
    currentBalance,
    primaryAccountName,
    detectedMonthlySIP,
    transactionCount,
    totalHistoricalInvested,
    investmentDurationYears,
  } = props

  if (isLoading) {
    return <CardGridSkeleton count={4} cols="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />
  }

  const currentBalanceDisplay = formatCurrency(currentBalance)
  const monthlySipDisplay = formatCurrency(detectedMonthlySIP)
  const totalInvestedDisplay = formatCurrency(totalHistoricalInvested)
  const durationMonths =
    totalHistoricalInvested > 0
      ? Math.max(1, Math.round(investmentDurationYears * 12))
      : Math.round(investmentDurationYears * 12)
  const avgPerMonth = durationMonths > 0 ? totalHistoricalInvested / durationMonths : 0

  return (
    <StatTiles label="Fund overview">
      <StatTile
        tone="ink"
        icon={<TrendingUp />}
        color={colors.app.purple}
        label="Current Balance"
        value={currentBalanceDisplay}
        note={primaryAccountName ?? undefined}
      />
      <StatTile
        icon={<Calculator />}
        color={colors.app.green}
        label="Monthly SIP"
        value={monthlySipDisplay}
        note={
          <>
            <span className="ledger-figure">{transactionCount.toLocaleString(getActiveLocale())}</span> transactions
          </>
        }
      />
      <StatTile
        icon={<Percent />}
        color={colors.app.blue}
        label="Total Invested"
        value={totalInvestedDisplay}
        note="Actual contributions"
      />

      {/* Was "Realized Gain": current balance minus contributions. Both sides of
          that subtraction are the same cash flows, so the difference was only the
          stray income/expense rows booked on the account -- 1,311 on 911,000 of
          real contributions, printed as "+0.14% returns". Nothing was realised
          and no gain was measured. Contribution span is a fact the ledger holds.
          A real gain needs the Current Value input further down the page. */}
      <StatTile
        icon={<CalendarRange />}
        color={colors.app.teal}
        label="Contributing Since"
        value={`${durationMonths} mo`}
        valueClass="text-app-teal"
        note={
          <>
            <span className="ledger-figure">{formatCurrency(avgPerMonth)}</span> avg / month
          </>
        }
      />
    </StatTiles>
  )
}

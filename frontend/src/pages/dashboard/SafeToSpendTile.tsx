import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router'

import ProgressBar from '@/components/shared/ProgressBar'
import { ROUTES } from '@/constants'
import { settingsLink } from '@/constants/settingsSections'
import { colors } from '@/constants/colors'
import { useLowBalanceThreshold, useSafeToSpend } from '@/hooks/api/useSafeToSpend'
import { cn } from '@/lib/cn'
import { addDaysToKey } from '@/lib/dateUtils'
import { formatCurrencyCompact, formatDate } from '@/lib/formatters'
import { pageStatus } from '@/lib/queryStatus'
import { PROJECTION_TOTAL, type LowBalanceWarning, type SafeToSpend } from '@/services/api/safeToSpend'

import Tile from './Tile'

const shortDate = (key: string) => formatDate(key, { month: 'short', day: 'numeric' })
const days = (count: number) => `${count} day${count === 1 ? '' : 's'}`

function LowBalance({ warning }: Readonly<{ warning: LowBalanceWarning }>) {
  const belowZero = warning.kind === 'below_zero'
  return (
    <p className={cn('mt-3 flex items-start gap-1.5 text-xs leading-5', belowZero ? 'text-app-red' : 'text-app-orange')}>
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {/* Named as an account, so an account called "Cash" never reads as all your cash. */}
        {warning.account === PROJECTION_TOTAL ? 'Total cash' : `${warning.account} account`} projected {belowZero ? 'below zero' : 'low'} on {shortDate(warning.date)}
      </span>
    </p>
  )
}

/** What the figure leaves out: transactions not imported yet, and accounts with no class. */
function gaps({ as_of, balance_as_of: through, liquid }: SafeToSpend): string[] {
  const left = liquid.unclassified_accounts
  return [
    ...(through !== null && through < addDaysToKey(as_of, -1) ? [`Balances up to ${shortDate(through)}`] : []),
    ...(left > 0 ? [`${left} unclassified account${left === 1 ? '' : 's'} left out`] : []),
  ]
}

function Figure({ data }: Readonly<{ data: SafeToSpend }>) {
  const { safe_to_spend: safe, cycle, pace } = data
  const until = cycle.basis === 'month_end' ? 'left this month' : 'to payday'
  return (
    <>
      <p className={cn('ledger-figure text-2xl font-semibold tracking-tight sm:text-3xl', safe < 0 ? 'text-app-red' : 'text-foreground')}>
        {safe < 0 ? `Short by ${formatCurrencyCompact(-safe)}` : formatCurrencyCompact(safe)}
      </p>
      <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
        {safe > 0 && cycle.days_left > 1 && `${formatCurrencyCompact(data.per_day)} a day, `}{days(cycle.days_left)} {until}
      </p>
      {pace && pace.budget > 0 && (
        <div className="mt-auto space-y-1.5 pt-3">
          <ProgressBar
            value={pace.spent}
            max={pace.budget}
            target={pace.expected}
            height={8}
            color={pace.spent > pace.expected ? colors.app.orange : colors.app.blue}
            ariaLabel={`${formatCurrencyCompact(pace.spent)} spent of ${formatCurrencyCompact(pace.budget)} this cycle`}
          />
          <p className="text-xs leading-5 text-text-tertiary">
            {pace.spent > pace.expected ? 'Faster than an even pace' : 'Within an even pace'}
          </p>
        </div>
      )}
      {gaps(data).map((gap) => <p key={gap} className="text-xs leading-5 text-text-tertiary">{gap}</p>)}
      {data.low_balance && <LowBalance warning={data.low_balance} />}
    </>
  )
}

/** What can be spent before payday; the line marks where an even pace would be. */
export default function SafeToSpendTile({ index, className }: Readonly<{ index: number; className?: string }>) {
  const [threshold] = useLowBalanceThreshold()
  const query = useSafeToSpend(threshold)
  const data = query.data
  // No cash, bank or wallet balance at all usually means nothing is classified yet.
  const unclassified = data !== undefined && data.liquid.spendable_accounts === 0
    && (data.liquid.unclassified_accounts > 0 || data.bill_count === 0)
  // Plain until there is a figure, so the colour always says something about it.
  let tone: 'blue' | 'amber' | undefined
  if (data && !unclassified) tone = data.safe_to_spend < 0 || data.low_balance ? 'amber' : 'blue'

  return (
    <Tile
      title="Safe to spend"
      to={ROUTES.BILL_CALENDAR}
      index={index}
      className={className}
      tone={tone}
      status={pageStatus([query])}
    >
      {data && !unclassified && <Figure data={data} />}
      {unclassified && (
        <div className="space-y-1 text-xs leading-5 text-muted-foreground">
          <p>No cash, bank or wallet account was found.</p>
          <Link to={settingsLink('Account Classifications')} className="inline-flex min-h-11 items-center font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]">
            Classify accounts
          </Link>
        </div>
      )}
    </Tile>
  )
}

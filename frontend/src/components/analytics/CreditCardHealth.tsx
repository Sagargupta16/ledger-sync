import { useMemo } from 'react'

import { motion } from 'motion/react'
import { AlertTriangle, CheckCircle, CircleHelp, Info } from 'lucide-react'
import { Link } from 'react-router'

import EmptyState from '@/components/shared/EmptyState'
import ErrorState from '@/components/shared/ErrorState'
import { PanelSkeleton } from '@/components/shared/LoadingSkeleton'
import ProgressBar from '@/components/shared/ProgressBar'
import { Money } from '@/components/ui'
import { settingsLink } from '@/constants/settingsSections'
import { useAccountClassifications } from '@/hooks/api/useAccountClassifications'
import { useClosedAccounts } from '@/hooks/api/useAccountStatus'
import { useAccountBalances } from '@/hooks/api/useAnalytics'
import type { AccountTypeValue } from '@/services/api/accountClassifications'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import {
  buildCreditCardAccount,
  getCreditCardUtilizationStatus,
  summarizeCreditCards,
  type CreditCardAccount,
  type CreditCardCoverageGap,
  type UnmeasuredCreditCard,
} from '@/lib/finance/creditCardUtilization'
import { usePreferencesStore, selectCreditCardLimits } from '@/store/preferencesStore'

import { tierOf, tierTint, UTILIZATION_BANDS, UTILIZATION_TIERS } from './creditCardTiers'

// Typed against the wire vocabulary rather than a bare string, so a typo or a
// rename of the backend enum value fails type-check here instead of silently
// matching no account and reporting zero credit cards.
const CREDIT_CARD_TYPE: AccountTypeValue = 'Credit Cards'

// Where a user actually sets a limit. Referenced in every "no limit" message so
// the empty state is actionable instead of just apologetic.
const LIMITS_LOCATION = 'Settings > Advanced > Credit Card Limits'

// Recommended utilization ceiling -- credit bureaus flag scores above 30%.
const UTILIZATION_TARGET = 30

const statusClass = (status: CreditCardAccount['status']) =>
  status === 'unknown' ? 'text-muted-foreground' : tierOf(status).text

const LINK_CLASS =
  'inline-flex min-h-11 items-center font-medium text-app-blue underline underline-offset-2 hover:text-app-blue-vibrant focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:min-h-0'

function countLabel(n: number): string {
  return `${n} ${n === 1 ? 'card' : 'cards'}`
}

/**
 * Why no percentage exists, in the user's terms. "no limits set" was printed even
 * when the user HAD set a limit of 0, contradicting the per-card row right below
 * it and sending them to settings to redo work already done, so each reason is
 * counted separately and only the ones that occur are named.
 */
function gapReason({ noLimit, zeroLimit, unavailable }: CreditCardCoverageGap): string {
  const parts: string[] = []
  if (noLimit > 0) {
    parts.push(noLimit === 1 ? 'one card has no limit set' : `${noLimit} cards have no limit set`)
  }
  if (zeroLimit > 0) {
    parts.push(zeroLimit === 1 ? 'one limit is set to 0' : `${zeroLimit} limits are set to 0`)
  }
  if (unavailable > 0) {
    parts.push(
      unavailable === 1 ? 'one balance is unavailable' : `${unavailable} balances are unavailable`,
    )
  }
  return parts.join(' and ')
}

/** The only call to action that is true for the gap at hand. Empty when none is. */
function gapAction(gap: CreditCardCoverageGap): string {
  if (gap.noLimit > 0) return `Add limits in ${LIMITS_LOCATION}.`
  if (gap.zeroLimit > 0) return `Raise a limit above 0 in ${LIMITS_LOCATION} to see utilization.`
  return ''
}

function emptyStateDescription(cardCountLabel: string, gap: CreditCardCoverageGap): string {
  const head = `Outstanding balances below are exact, but ${gapReason(gap)}, so any utilization across ${cardCountLabel} would be invented rather than measured.`
  const action = gapAction(gap)
  return action ? `${head} ${action}` : head
}

function StatusIcon({ status }: Readonly<{ status: CreditCardAccount['status'] }>) {
  if (status === 'unknown') return <CircleHelp className="w-4 h-4 text-muted-foreground shrink-0" />
  if (status === 'high' || status === 'critical') return <AlertTriangle className="w-4 h-4 shrink-0" />
  return <CheckCircle className="w-4 h-4 shrink-0" />
}

function utilizationBar(utilization: number, ariaLabel: string) {
  return (
    <ProgressBar
      value={Math.min(100, utilization)}
      color={tierOf(getCreditCardUtilizationStatus(utilization)).fill}
      height={8}
      target={UTILIZATION_TARGET}
      bands={UTILIZATION_BANDS}
      ariaLabel={ariaLabel}
    />
  )
}

/** Label plus amount. `<Money>` keeps the digits from truncating in the flex row. */
function AmountRow({ label, value }: Readonly<{ label: string; value: number | null }>) {
  return (
    <div className="mt-1 flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <span className="min-w-0 truncate">{label}</span>
      {value === null ? (
        <span className="shrink-0 whitespace-nowrap font-medium">Unavailable</span>
      ) : (
        <Money value={value} className="text-xs" />
      )}
    </div>
  )
}

/** Short badge for the reason a percentage is missing, so the row explains itself. */
function unmeasuredBadge(card: UnmeasuredCreditCard): string {
  if (card.balance === null) return 'Balance unavailable'
  return card.creditLimit === 0 ? 'Limit is 0' : 'No limit set'
}

function unmeasuredReason(card: UnmeasuredCreditCard): string {
  if (card.balance === null) {
    return 'This balance did not come back as a number, so nothing is computed from it.'
  }
  return card.creditLimit === 0
    ? 'Limit is set to 0, so there is no headroom to measure.'
    : 'Utilization and available credit stay hidden until you set this limit.'
}

function CardRow({ card }: Readonly<{ card: CreditCardAccount }>) {
  const label = card.name.replace(' Credit Card', '')

  return (
    <div className={`border-t border-[var(--hairline-1)] py-4 first:border-t-0 ${statusClass(card.status)}`}>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex min-w-0 items-center gap-2">
          <StatusIcon status={card.status} />
          <span className="truncate text-sm font-medium text-foreground" title={label}>
            {label}
          </span>
        </div>
        {card.utilization === null ? (
          <span className="shrink-0 text-xs font-medium text-muted-foreground">
            {unmeasuredBadge(card)}
          </span>
        ) : (
          <span className="shrink-0 font-bold tabular-nums">{formatPercent(card.utilization)}</span>
        )}
      </div>

      {card.utilization !== null &&
        utilizationBar(
          card.utilization,
          `${label} utilization ${formatPercent(card.utilization)}, target under 30%`,
        )}

      <AmountRow label="Outstanding" value={card.balance} />

      {card.utilization === null ? (
        <p className="mt-1 text-xs text-muted-foreground">{unmeasuredReason(card)}</p>
      ) : (
        <AmountRow
          label={`Available of ${formatCurrency(card.creditLimit)}`}
          value={card.availableCredit}
        />
      )}
    </div>
  )
}

export default function CreditCardHealth() {
  const balancesQuery = useAccountBalances()
  const { data: balanceData, isLoading: isBalanceLoading } = balancesQuery
  const creditCardLimits = usePreferencesStore(selectCreditCardLimits)

  // Primary classification source: user-maintained account types from
  // Settings -> Accounts. Previously this component only looked for the
  // literal word "credit" in the account name -- cards named "HDFC Millennia"
  // or "Amazon Pay Card" were silently dropped.
  const classificationsQuery = useAccountClassifications()
  const { data: classifications, isLoading: isClassifyLoading } = classificationsQuery
  // Settings offers no limit for a closed card, so it is not rated here either.
  const closedAccountsQuery = useClosedAccounts()
  const { data: closedAccounts, isLoading: isClosedLoading } = closedAccountsQuery

  const isLoading = isBalanceLoading || isClassifyLoading || isClosedLoading
  // A failed classification read would silently fall back to the name match
  // and drop user-classified cards, and a failed closed-list read would rate
  // closed cards, so each is an error here too, not a subset.
  const isError = balancesQuery.isError || classificationsQuery.isError || closedAccountsQuery.isError

  const creditCards = useMemo((): CreditCardAccount[] => {
    if (!balanceData?.accounts) return []

    const cards: CreditCardAccount[] = []

    Object.entries(balanceData.accounts).forEach(([name, data]) => {
      if (closedAccounts?.includes(name)) return

      // Prefer the user's explicit classification. Fall back to the old name
      // match only when the account hasn't been classified yet -- so users
      // who haven't visited Settings > Accounts still see their cards.
      const classifiedType = classifications?.[name]
      const isClassifiedCreditCard = classifiedType === CREDIT_CARD_TYPE
      const isNameHintedCreditCard = !classifiedType && name.toLowerCase().includes('credit')

      if (isClassifiedCreditCard || isNameHintedCreditCard) {
        cards.push(buildCreditCardAccount(name, data.balance, creditCardLimits[name]))
      }
    })

    // Rateable cards first, then unmeasured ones by balance so the biggest
    // unmeasured exposure is still near the top.
    return cards.sort((a, b) => {
      if (a.utilization === null && b.utilization === null) return (b.balance ?? -1) - (a.balance ?? -1)
      if (a.utilization === null) return 1
      if (b.utilization === null) return -1
      return b.utilization - a.utilization
    })
  }, [balanceData, creditCardLimits, classifications, closedAccounts])

  // Every aggregate needing a denominator is computed over measured cards only,
  // and the coverage is always disclosed next to the number.
  const {
    measured,
    unmeasuredCount,
    gap,
    totalBalance,
    measuredBalance,
    measuredLimit,
    overallUtilization,
  } = summarizeCreditCards(creditCards)

  if (isLoading) {
    return <PanelSkeleton blockClassName="h-20" blocks={3} />
  }

  if (isError) {
    const retryCreditCards = () => {
      if (balancesQuery.isError) void balancesQuery.refetch()
      if (classificationsQuery.isError) void classificationsQuery.refetch()
      if (closedAccountsQuery.isError) void closedAccountsQuery.refetch()
    }
    return (
      <ErrorState
        variant="card"
        title="Unable to load credit card health"
        message="Your card balances or account types couldn't be loaded. Try again to see utilization."
        onRetry={retryCreditCards}
      />
    )
  }

  if (creditCards.length === 0) {
    return (
      <div className="ledger-panel p-panel">
        <div className="flex items-center gap-3 mb-4">
          <h3 className="text-panel-title">Credit Card Health</h3>
        </div>
        <p className="text-muted-foreground">No credit card accounts found in your transactions.</p>
      </div>
    )
  }

  const cardCountLabel = countLabel(creditCards.length)
  // The denominator's provenance travels with the number everywhere it appears.
  const coverage = `${measured.length} of ${creditCards.length} cards with limits set`
  const coverageLabel =
    overallUtilization === null
      ? `utilization unavailable, ${gapReason(gap)}`
      : `${formatPercent(overallUtilization)} utilization across ${coverage}`
  // Only offer "go set a limit" when a limit is actually absent. When every
  // unmeasured card carries a deliberate 0, the setting is already done.
  const limitsAction = gapAction(gap)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="ledger-panel p-panel"
    >
      <div className="mb-4 flex items-center gap-3">
        <div className="min-w-0">
          <h3 className="text-panel-title">Credit Card Health</h3>
          <p className="text-xs text-muted-foreground">
            {cardCountLabel} &bull; {coverageLabel}
          </p>
        </div>
      </div>

      {/* Overall utilization -- suppressed entirely when no limit is known */}
      <div className="mb-2 border-y border-[var(--hairline-1)] py-4">
        {overallUtilization === null ? (
          <EmptyState
            icon={CircleHelp}
            title={
              gap.noLimit > 0
                ? 'Utilization needs your credit limits'
                : 'Utilization needs a limit above 0'
            }
            description={emptyStateDescription(cardCountLabel, gap)}
            actionLabel={limitsAction ? 'Open credit card limits' : undefined}
            actionHref={limitsAction ? settingsLink('Anomalies and Accounts') : undefined}
            variant="compact"
          />
        ) : (
          <>
            <div className="flex justify-between items-center gap-3 mb-2">
              <span className="text-sm font-medium">Credit utilization</span>
              <span className={`font-bold tabular-nums ${tierOf(getCreditCardUtilizationStatus(overallUtilization)).text}`}>
                {formatPercent(overallUtilization)}
              </span>
            </div>
            {utilizationBar(
              overallUtilization,
              `Credit utilization ${formatPercent(overallUtilization)} across ${coverage}, target under 30%`,
            )}
            {/* Scoped to the measured cards, so the ratio above is auditable
                from its own numerator and denominator. */}
            {unmeasuredCount > 0 && (
              <AmountRow
                label={`Outstanding on ${countLabel(measured.length)} with limits`}
                value={measuredBalance}
              />
            )}
            <AmountRow label="Limits you have set" value={measuredLimit} />
          </>
        )}
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--hairline-1)] pt-3">
          <span className="min-w-0 text-sm font-medium">
            {gap.unavailable > 0
              ? `Total outstanding, ${creditCards.length - gap.unavailable} of ${cardCountLabel}`
              : `Total outstanding, all ${cardCountLabel}`}
          </span>
          <Money value={totalBalance} bold />
        </div>
      </div>

      {/* Individual Cards */}
      <div>
        {creditCards.map((card) => (
          <CardRow key={card.name} card={card} />
        ))}
      </div>

      {/* Coverage gap -- only when there is a measured ratio to qualify */}
      {measured.length > 0 && unmeasuredCount > 0 && (
        <output className="mt-4 flex items-start gap-2.5 rounded-2xl bg-app-blue/10 px-3.5 py-3 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-app-blue" aria-hidden />
          <p className="min-w-0 text-foreground">
            {unmeasuredCount} of {creditCards.length} cannot be rated: {gapReason(gap)}. Those balances
            are in the total above but out of every ratio, because guessing a limit would fake the
            percentage.{' '}
            {limitsAction && (
              <Link to={settingsLink('Anomalies and Accounts')} className={LINK_CLASS}>
                Fix this in {LIMITS_LOCATION}
              </Link>
            )}
          </p>
        </output>
      )}

      {/* Recommendations */}
      {measured.some((c) => c.status === 'critical' || c.status === 'high') && (
        <div className="mt-4 rounded-2xl bg-app-yellow/10 px-3.5 py-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-app-yellow flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-app-yellow">High Utilization Warning</p>
              <p className="text-xs text-muted-foreground mt-1">
                Credit utilization above 30% can affect your credit score. Consider paying down balances
                on high-utilization cards.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* The key to every bar above: the same bands in the same tints. */}
      <div className="mt-4 grid grid-cols-2 gap-1 overflow-hidden rounded-md text-center sm:grid-cols-4">
        {UTILIZATION_TIERS.map((tier) => (
          <div key={tier.status} className="p-2" style={{ backgroundColor: tierTint(tier.fill) }}>
            <p className="text-xs font-medium text-foreground">{tier.range}</p>
            <p className="text-caption text-muted-foreground">{tier.label}</p>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

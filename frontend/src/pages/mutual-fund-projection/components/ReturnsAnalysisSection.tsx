
import { MS_PER_DAY, MS_PER_YEAR } from '@/lib/dateUtils'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import { MIN_ANNUALISED_SPAN_DAYS } from '@/lib/xirr'
import { BASE_CURRENCY, getCurrencyMeta } from '@/constants/currencies'

const DAYS_PER_YEAR = MS_PER_YEAR / MS_PER_DAY
// The input is labelled and parsed in INR, so its hint must be the raw INR
// book balance -- formatCurrency would convert it into the display currency.
const BASE_LOCALE = getCurrencyMeta(BASE_CURRENCY).locale

interface ReturnsAnalysisSectionProps {
  currentValueInput: number
  currentBalance: number
  onCurrentValueChange: (value: number) => void
  overrideGainsPercent: number
  overrideGains: number
  totalHistoricalInvested: number
  /** Null when the entered value has no annual rate that explains it. */
  xirrPercent: number | null
  investmentDurationYears: number
  effectiveCurrentValue: number
  currentValueLabel: string
  effectiveValueLabel: string
  totalReturnColorClass: string
  totalReturnSignPrefix: string
  xirrColorClass: string
  xirrSignPrefix: string
  /** True once the user supplies a real market value, which is what makes the two rate tiles meaningful. */
  hasCurrentValueOverride: boolean
}

export function ReturnsAnalysisSection(props: Readonly<ReturnsAnalysisSectionProps>) {
  const {
    currentValueInput,
    currentBalance,
    onCurrentValueChange,
    overrideGainsPercent,
    overrideGains,
    totalHistoricalInvested,
    xirrPercent,
    investmentDurationYears,
    effectiveCurrentValue,
    currentValueLabel,
    effectiveValueLabel,
    totalReturnColorClass,
    totalReturnSignPrefix,
    xirrColorClass,
    xirrSignPrefix,
    hasCurrentValueOverride,
  } = props
  // calculateXIRR returns an absolute, not annualised, return under one year.
  const isAnnualised = investmentDurationYears * DAYS_PER_YEAR >= MIN_ANNUALISED_SPAN_DAYS
  const rateSuffix = isAnnualised ? '% p.a.' : '%'

  return (
    <section className="mt-4 border-t border-border pt-4" aria-labelledby="returns-analysis-title">
      <h3
        id="returns-analysis-title"
        className="mb-4 text-panel-title"
      >
        Returns Analysis
      </h3>
      <div className="grid grid-cols-1 gap-tile sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <label
            htmlFor="current-value"
            className="block text-sm font-medium text-muted-foreground mb-2"
          >
            Current Value ({'₹'})
          </label>
          <input
            id="current-value"
            type="number"
            inputMode="decimal"
            value={currentValueInput || ''}
            placeholder={currentBalance.toLocaleString(BASE_LOCALE, { maximumFractionDigits: 2 })}
            onChange={(e) => onCurrentValueChange(Number(e.target.value))}
            className="ledger-control min-h-11 w-full rounded-full border px-3 py-2.5 text-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-10"
            min="0"
            step="1000"
          />
          <p className="text-xs text-muted-foreground mt-1">{currentValueLabel}</p>
        </div>

        {/* Both rate tiles need a market value. Without the override,
            effectiveCurrentValue falls back to the book balance -- the same
            contributions the denominator is built from -- so the "return" would
            be a rounding residue (+0.14% on the owner's real fund). Show the
            prompt instead of a number that looks measured and is not. */}
        {hasCurrentValueOverride ? (
          <div className="flex flex-col justify-center">
            <p className="text-sm text-muted-foreground">Total Return</p>
            <p
              className={`ledger-figure break-words text-2xl font-bold ${totalReturnColorClass}`}
              aria-live="polite"
              title={`${totalReturnSignPrefix}${formatPercent(overrideGainsPercent, false, 2)}`}
            >
              {totalReturnSignPrefix}
              {formatPercent(overrideGainsPercent, false, 2)}
            </p>
            <p className="ledger-figure mt-1 text-xs text-muted-foreground">
              {formatCurrency(overrideGains)} on {formatCurrency(totalHistoricalInvested)}
            </p>
          </div>
        ) : (
          <div className="flex flex-col justify-center">
            <p className="text-sm text-muted-foreground">Total Return</p>
            <p className="text-2xl font-bold text-text-quaternary">Not available</p>
            <p className="text-xs text-muted-foreground mt-1">
              Enter a current value to compute
            </p>
          </div>
        )}

        {hasCurrentValueOverride && xirrPercent !== null ? (
          <div className="flex flex-col justify-center">
            <p className="text-sm text-muted-foreground">
              {isAnnualised ? 'Annualized Return (XIRR)' : 'Absolute Return (under 1 year)'}
            </p>
            <p
              className={`ledger-figure break-words text-2xl font-bold ${xirrColorClass}`}
              aria-live="polite"
              title={`${xirrSignPrefix}${xirrPercent.toFixed(2)}${rateSuffix}`}
            >
              {xirrSignPrefix}
              {xirrPercent.toFixed(2)}{rateSuffix}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Over{' '}
              <span className="ledger-figure">{investmentDurationYears.toFixed(1)}</span> years
            </p>
          </div>
        ) : (
          <div className="flex flex-col justify-center">
            <p className="text-sm text-muted-foreground">Annualized Return (XIRR)</p>
            <p className="text-2xl font-bold text-text-quaternary">Not available</p>
            <p className="text-xs text-muted-foreground mt-1">
              {hasCurrentValueOverride ? 'No yearly rate fits this value' : 'Needs a current value, not just contributions'}
            </p>
          </div>
        )}

        <div className="flex flex-col justify-center">
          <p className="text-sm text-muted-foreground">Effective Value</p>
          <p
            className="ledger-figure break-words text-2xl font-bold text-app-orange"
            aria-live="polite"
          >
            {formatCurrency(effectiveCurrentValue)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">{effectiveValueLabel}</p>
        </div>
      </div>
    </section>
  )
}

import { useId, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui'
import { compareTaxRegimes } from '@/lib/finance/taxPlanning'
import { formatCurrency, formatPercent } from '@/lib/formatters'
import { deductionLabel, OLD_REGIME_DEDUCTIONS, sectionTooltip } from '@/lib/tax-config'

import DeductionInput from './DeductionInput'
import DeductionSaveBar from './DeductionSaveBar'
import RegimeBars, { type RegimeBar } from './RegimeBars'
import RegimeVerdict from './RegimeVerdict'
import { useDeductionDraft } from './useDeductionDraft'

interface Props {
  grossIncome: number
  fyYear: number
  salaryMonthsCount: number
  hasEmploymentIncome?: boolean
  employmentIncome?: number
}

export default function RegimeComparison({
  grossIncome,
  fyYear,
  salaryMonthsCount,
  hasEmploymentIncome = salaryMonthsCount > 0,
  employmentIncome,
}: Readonly<Props>) {
  const deductionFieldsId = useId()
  // Saved per tax year, so the amounts survive a visit; edits apply at once.
  const deductions = useDeductionDraft(fyYear)
  const [showDeductions, setShowDeductions] = useState(false)

  const comparison = compareTaxRegimes({
    grossIncome,
    fyYear,
    salaryMonthsCount,
    hasEmploymentIncome,
    employmentIncome,
    oldRegimeDeductions: deductions.total,
  })
  if (!comparison) return null
  const { newTax, oldTax, newIsBetter, oldIsBetter, totalDeductions } = comparison

  const regimes: readonly RegimeBar[] = [
    {
      name: 'New Regime',
      tax: newTax.totalTax,
      fill: 'bg-app-orange',
      isBetter: newIsBetter,
      detail: (
        <>
          <span>Effective rate: {formatPercent(comparison.newEffectiveRate)}</span>
          <span>Standard deduction: {formatCurrency(newTax.standardDeduction)}</span>
        </>
      ),
    },
    {
      name: 'Old Regime',
      tax: oldTax.totalTax,
      fill: 'bg-app-blue',
      isBetter: oldIsBetter,
      detail: (
        <>
          <span>
            Effective rate: {formatPercent(comparison.oldEffectiveRate)}
            {totalDeductions > 0
              ? <span className="text-app-green"> (with {formatCurrency(totalDeductions)} deductions)</span>
              : ' (without deductions)'}
          </span>
          <span>Standard deduction: {formatCurrency(oldTax.standardDeduction)}</span>
        </>
      ),
    },
  ]

  return (
    <div className="space-y-tile">
      <RegimeBars regimes={regimes} saving={comparison.difference} />

      <div className="border-y border-border py-3">
        <Button
          type="button"
          onClick={() => setShowDeductions(!showDeductions)}
          variant="ghost"
          size="sm"
          icon={
            showDeductions ? (
              <ChevronLeft className="w-4 h-4 rotate-[-90deg]" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )
          }
          aria-expanded={showDeductions}
          aria-controls={deductionFieldsId}
          className="w-full justify-start whitespace-normal px-0 text-left"
        >
          Enter your deductions to compare accurately
          {totalDeductions > 0 && (
            <span className="ml-2 text-xs font-semibold text-app-green">
              Total: {formatCurrency(totalDeductions)}
            </span>
          )}
        </Button>

        {showDeductions && (
          <div id={deductionFieldsId} className="mt-4 space-y-tile">
            <div className="grid grid-cols-1 gap-tile min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
              {OLD_REGIME_DEDUCTIONS.map((field) => (
                <DeductionInput
                  key={`${fyYear}-${field.key}`}
                  id={`${deductionFieldsId}-${field.key.replaceAll(/[^A-Za-z0-9]/g, '')}`}
                  label={deductionLabel(field, fyYear)}
                  sublabel={field.hint}
                  title={sectionTooltip(field.key, fyYear)}
                  value={deductions.values[field.key]}
                  max={field.max}
                  showHeadroom={field.headroom}
                  disabled={deductions.isLoading}
                  onChange={(amount) => deductions.setValue(field.key, amount)}
                />
              ))}
            </div>
            <DeductionSaveBar draft={deductions} fyStartYear={fyYear} />
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border bg-[var(--overlay-2)] px-4 py-3" aria-live="polite">
        {deductions.isError && (
          <div className="mb-2 flex flex-wrap items-center gap-x-2 text-xs text-app-orange">
            <span>Saved deductions could not be loaded, so this comparison leaves them out.</span>
            <Button type="button" variant="ghost" size="sm" onClick={deductions.retry}>
              Retry
            </Button>
          </div>
        )}
        <RegimeVerdict comparison={comparison} />
      </div>
    </div>
  )
}

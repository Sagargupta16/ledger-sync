import { Money } from '@/components/ui'
import type { compareTaxRegimes } from '@/lib/finance/taxPlanning'
import { formatCurrency } from '@/lib/formatters'

type Comparison = NonNullable<ReturnType<typeof compareTaxRegimes>>

function BreakEvenDetail({ comparison }: Readonly<{ comparison: Comparison }>) {
  if (!comparison.newIsBetter) {
    return (
      <p className="mt-2 text-sm text-muted-foreground">
        Claim only deductions you qualify for when filing your return.
      </p>
    )
  }
  if (comparison.breakEvenDeduction === null) {
    return (
      <p className="mt-2 text-sm text-muted-foreground">
        Old Regime still costs more with up to {formatCurrency(comparison.breakEvenLimit)} in
        additional deductions. This comparison limit is not a statutory deduction cap.
      </p>
    )
  }
  return (
    <p className="mt-2 text-sm text-muted-foreground">
      Old Regime matches or beats this estimate at{' '}
      <span className="font-semibold text-foreground">
        {formatCurrency(comparison.breakEvenDeduction)}
      </span>{' '}
      in total deductions.
      {comparison.totalDeductions > 0 && (
        <span>
          {' '}That is {formatCurrency(comparison.additionalDeductionToBreakEven ?? 0)} more
          than the deductions entered above.
        </span>
      )}
    </p>
  )
}

/** Which regime wins, by how much, and the deductions at which that flips. */
export default function RegimeVerdict({ comparison }: Readonly<{ comparison: Comparison }>) {
  if (comparison.equalTax) {
    return (
      <p className="text-sm text-muted-foreground">
        Both regimes give the same estimated tax with these inputs.
      </p>
    )
  }
  return (
    <>
      <p className="text-sm">
        <span className="font-semibold text-foreground">
          {comparison.newIsBetter ? 'New Regime' : 'Old Regime'}
        </span>
        {' saves you '}
        <Money value={comparison.difference} bold className="text-app-green" />
        {comparison.newIsBetter && comparison.totalDeductions === 0
          ? ' without additional deductions.'
          : '.'}
      </p>
      <BreakEvenDetail comparison={comparison} />
    </>
  )
}

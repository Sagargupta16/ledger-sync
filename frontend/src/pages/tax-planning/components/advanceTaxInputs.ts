import { MONTHS_PER_YEAR } from '@/lib/dateUtils'
import { calculateTax, getStandardDeduction, getTaxSlabs } from '@/lib/taxCalculator'

import type { TaxPlanningModel } from '../useTaxPlanning'

export interface AdvanceTaxEstimate {
  /** Income tax for the year with surcharge and cess, as the page estimates it. */
  projectedTax: number
  /** Tax on the employment income alone: what salary TDS covers. */
  salaryTds: number
}

/**
 * The planner's starting figures, read from the page's own estimate so the
 * advance-tax base matches the liability shown above it.
 *
 * Professional tax is left out: it is a state levy, not income tax. Salary TDS
 * (1961 Act s.192, 2025 Act s.392) withholds the year's tax on salary,
 * including RSU perquisites, at the average rate, so the estimate is the tax on
 * the employment income alone and what remains is tax on other income. It uses
 * the regime the salary is paid under (Settings), not the one being viewed, so
 * the other regime's view shows what that TDS leaves unpaid. The user replaces
 * it with the Form 26AS or AIS figure.
 */
export function advanceTaxEstimate(planning: TaxPlanningModel): AdvanceTaxEstimate {
  const projectedTax = Math.max(0, planning.display.totalTax - planning.display.professionalTax)
  const result = planning.annualTaxComputation ?? planning.taxComputation
  // The annual result is rebuilt for the viewed regime, so only the recorded one knows this.
  const { paidRegime } = planning.taxComputation
  const employment = result.hasEmploymentIncome ? Math.max(0, result.grossEmploymentIncome ?? 0) : 0
  if (employment === 0) return { projectedTax, salaryTds: 0 }
  const salaryTax = calculateTax(
    employment,
    getTaxSlabs(result.fyYear, paidRegime),
    Math.min(getStandardDeduction(result.fyYear, paidRegime), employment),
    false,
    MONTHS_PER_YEAR,
    paidRegime === 'new',
    result.fyYear,
  )
  return { projectedTax, salaryTds: salaryTax.totalTax }
}

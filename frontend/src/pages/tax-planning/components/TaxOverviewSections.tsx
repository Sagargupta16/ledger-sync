import { ListTree, Receipt } from 'lucide-react'
import { motion } from 'motion/react'

import EffectiveTaxRateChart from '@/components/analytics/EffectiveTaxRateChart'
import TaxableIncomeTable from '@/components/analytics/TaxableIncomeTable'
import TaxSlabBreakdown from '@/components/analytics/TaxSlabBreakdown'
import TaxSummaryCards from '@/components/analytics/TaxSummaryCards'
import TaxSummaryGrid from '@/components/analytics/TaxSummaryGrid'
import { CollapsibleSection, Money } from '@/components/ui'
import { fadeUpItem } from '@/constants/animations'
import { formatTaxYearLabel } from '@/lib/tax-config'
import { taxYearKey } from '@/lib/tax-config/taxYear'
import { FY_START_MONTH } from '@/lib/taxCalculator'

import type { TaxPlanningModel } from '../useTaxPlanning'
import AdvanceTaxPlanner from './AdvanceTaxPlanner'
import AisTdsCard from './AisTdsCard'
import TdsScheduleChart from './TdsScheduleChart'
import WithholdingSummary from './WithholdingSummary'

interface Props {
  planning: TaxPlanningModel
}

export default function TaxOverviewSections({ planning }: Readonly<Props>) {
  // The tax year's own name, as in the page's year control; a year that does not start in April has none.
  const yearLabel = planning.fiscalYearStartMonth === FY_START_MONTH
    ? formatTaxYearLabel(planning.fyYear)
    : planning.effectiveFY
  return (
    <>
      <motion.div variants={fadeUpItem}>
        <TaxSummaryCards
          isLoading={false}
          netTaxableIncome={planning.display.net}
          grossTaxableIncome={planning.display.gross}
          totalTax={planning.display.totalTax}
          isProjecting={planning.useSalaryProjection}
          prevNetTaxableIncome={planning.isCurrentFY || planning.useSalaryProjection ? null : planning.prevFYDisplay?.net}
          prevGrossTaxableIncome={planning.isCurrentFY ? null : planning.prevFYDisplay?.gross}
          prevTotalTax={planning.isCurrentFY ? null : planning.prevFYDisplay?.totalTax}
        />
      </motion.div>

      {planning.paidTaxEstimate && (
        <WithholdingSummary
          estimate={planning.paidTaxEstimate}
          salaryMonths={planning.paidMonthIndices.length}
          fiscalYear={planning.effectiveFY}
          fiscalYearStartMonth={planning.fiscalYearStartMonth}
        />
      )}

      {!planning.paidTaxEstimate && planning.fiscalYearStartMonth === FY_START_MONTH && (
        <AisTdsCard taxYear={taxYearKey(planning.fyYear)} />
      )}

      {planning.salaryProjection && (
        <section aria-label="Cash and RSU compensation" className="ledger-panel p-panel">
          <h2 className="text-panel-title">Cash and retained shares</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Employment compensation only. RSUs are taxed on the gross vest; retained shares remain invested.
            The annual tax estimate also includes other taxable income recorded for this year.
          </p>
          <dl className="mt-4 grid grid-cols-1 gap-tile min-[360px]:grid-cols-2 sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Net share value</dt>
              <dd className="mt-1 text-lg"><Money value={planning.salaryProjection.netShareValue} bold /></dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Share tax withholding</dt>
              <dd className="mt-1 text-lg"><Money value={planning.salaryProjection.rsuWithholding} bold /></dd>
              <dd className="mt-1 text-xs leading-5 text-muted-foreground">
                <Money value={planning.salaryProjection.rsuRecordedWithholding} /> recorded;
                {' '}<Money value={planning.salaryProjection.rsuEstimatedWithholding} /> estimated
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Cash + net share value</dt>
              <dd className="mt-1 text-lg"><Money value={planning.salaryProjection.netCompensation} bold /></dd>
              <dd className="mt-1 text-xs text-muted-foreground">Combined net compensation</dd>
            </div>
          </dl>
        </section>
      )}

      <motion.div variants={fadeUpItem}>
        {/* Keyed by year so a TDS figure typed for one year never carries into another. */}
        <AdvanceTaxPlanner key={planning.effectiveFY} planning={planning} />
      </motion.div>

      <motion.div variants={fadeUpItem}>
        <CollapsibleSection title="Tax Slab Breakdown" icon={ListTree} defaultExpanded={false}>
          <TaxSlabBreakdown
            isNewRegime={planning.isNewRegime}
            taxSlabs={planning.taxSlabs}
            slabBreakdown={planning.display.slabBreakdown}
            grossTaxableIncome={planning.display.gross}
            standardDeduction={planning.standardDeduction}
            yearLabel={yearLabel}
            baseTax={planning.display.baseTax}
            rebate87A={planning.display.rebate87A}
            surcharge={planning.display.surcharge}
            cess={planning.display.cess}
            professionalTax={planning.display.professionalTax}
            totalTax={planning.display.totalTax}
            isProjecting={planning.useSalaryProjection}
          />
        </CollapsibleSection>
      </motion.div>

      <motion.div variants={fadeUpItem}>
        <TaxSummaryGrid
          yearLabel={yearLabel}
          grossTaxableIncome={planning.display.gross}
          totalTax={planning.display.totalTax}
          totalIncome={planning.display.income}
          metrics={planning.overviewMetrics}
          isProjecting={planning.useSalaryProjection}
        />
      </motion.div>

      {planning.showTdsSchedule && planning.tdsSchedule.length > 0 && (
        <motion.div variants={fadeUpItem}>
          <TdsScheduleChart
            schedule={planning.tdsSchedule}
            paidMonthIndices={planning.paidMonthIndices}
            paidEstimate={planning.paidTaxEstimate}
          />
        </motion.div>
      )}

      <EffectiveTaxRateChart
        taxSlabs={planning.taxSlabs}
        isNewRegime={planning.isNewRegime}
        fyYear={planning.fyYear}
        yearLabel={yearLabel}
        currentIncome={planning.display.gross}
        currentTax={planning.display.totalTax}
        hasEmploymentIncome={planning.hasEmploymentIncome}
      />

      {!planning.useSalaryProjection && (
        <motion.div variants={fadeUpItem}>
          <CollapsibleSection title="Taxable Income Detail" icon={Receipt} defaultExpanded={false}>
            <TaxableIncomeTable
              yearLabel={yearLabel}
              incomeGroups={planning.currentFYData?.incomeGroups}
              netTaxableIncome={planning.netTaxableIncome}
            />
          </CollapsibleSection>
        </motion.div>
      )}
    </>
  )
}

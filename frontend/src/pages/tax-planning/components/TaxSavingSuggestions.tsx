import { Lightbulb } from 'lucide-react'
import { motion } from 'motion/react'

import { CollapsibleSection } from '@/components/ui'
import { fadeUpItem } from '@/constants/animations'
import { formatSectionRef, getTaxConfig, isAct2025Year } from '@/lib/tax-config'

import type { TaxPlanningModel } from '../useTaxPlanning'
import TaxTip from './TaxTip'

interface Props {
  planning: TaxPlanningModel
}

const lakh = (amount: number) => `${amount / 100_000}L`

export default function TaxSavingSuggestions({ planning }: Readonly<Props>) {
  const { newRegime } = getTaxConfig(planning.fyYear)
  const { maxIncome, maxRebate } = newRegime.rebate87A
  const isNewAct = isAct2025Year(planning.fyYear)
  const section = (key: Parameters<typeof formatSectionRef>[0]) => formatSectionRef(key, planning.fyYear)
  /** A 1961 Act section with no checked 2025 Act number in lib/tax-config/sections.ts, so it is only marked as old. */
  const oldSection = (name: string) => (isNewAct ? `Old Sec ${name}` : `Sec ${name}`)
  const rebateTitle = isNewAct ? 's.156 (old 87A) Rebate' : 'Section 87A Rebate'
  const rebateDescription =
    newRegime.standardDeduction > 0
      ? `Income up to ${lakh(maxIncome)}: Full tax rebate (zero tax up to ${lakh(maxIncome + newRegime.standardDeduction)} after standard deduction).`
      : `Income up to ${lakh(maxIncome)}: Full tax rebate.`

  return (
    <motion.div variants={fadeUpItem}>
      <CollapsibleSection title="Tax Saving Suggestions" icon={Lightbulb} defaultExpanded={false}>
        <p className="text-xs text-muted-foreground mb-4">
          {planning.isNewRegime
            ? 'New regime: limited deductions, lower rates'
            : 'Old regime: maximize deductions to reduce taxable income'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-tile">
          {planning.isNewRegime ? (
            <>
              <TaxTip
                title="Standard Deduction"
                amount={planning.standardDeduction}
                description="Automatically applied to salaried individuals. No action needed."
              />
              <TaxTip
                title="NPS, employer contribution"
                amount={null}
                description={`${oldSection('80CCD(2)')}: Up to 14% of basic salary contributed by employer is deductible even in New Regime.`}
              />
              <TaxTip
                title="Home Loan Interest (Let-out)"
                amount={null}
                description={`${section('24(b)')}: Interest on loan for let-out property is fully deductible (no limit). Self-occupied is NOT allowed in New Regime.`}
              />
              <TaxTip
                title="Agniveer Corpus Fund"
                amount={null}
                description={`${oldSection('80CCH')}: Full deduction for contributions to the Agniveer scheme.`}
              />
              <TaxTip title={rebateTitle} amount={maxRebate} description={rebateDescription} />
              <TaxTip
                title="Consider Old Regime?"
                amount={null}
                description={`If you have significant ${section('80C')} investments (1.5L), HRA, home loan interest, or medical insurance, Old Regime may save more. Compare both.`}
              />
            </>
          ) : (
            <>
              <TaxTip
                title={section('80C')}
                amount={150000}
                description="PPF, ELSS, LIC, EPF, tuition fees, home loan principal. Max deduction: 1.5L."
              />
              <TaxTip
                title={`${section('80CCD(1B)')}: NPS`}
                amount={50000}
                description={`Additional 50K deduction for NPS contributions (over and above ${section('80C')}).`}
              />
              <TaxTip
                title={`${section('80D')}: Health Insurance`}
                amount={75000}
                description="Self/family: 25K (50K if senior). Parents: 25K (50K if senior). Total max: 75K-1L."
              />
              <TaxTip
                title={`${section('24(b)')}: Home Loan Interest`}
                amount={200000}
                description="Interest on self-occupied property loan: up to 2L deduction per year."
              />
              <TaxTip
                title="HRA Exemption"
                amount={null}
                description={`If you live in rented housing and receive HRA as part of salary, claim exemption under ${section('HRA')}.`}
              />
              <TaxTip
                title={`${oldSection('80E')}: Education Loan`}
                amount={null}
                description="Full interest deduction on education loan for self, spouse, or children. No upper limit. Available for 8 years."
              />
              <TaxTip
                title={`${oldSection('80G')}: Donations`}
                amount={null}
                description="50% or 100% deduction for donations to approved charities. Keep receipts with PAN of the organization."
              />
              <TaxTip
                title={`${oldSection('80TTA')}: Savings Interest`}
                amount={10000}
                description={`Interest from savings bank accounts: up to 10K deduction (50K for senior citizens under ${oldSection('80TTB')}).`}
              />
            </>
          )}
        </div>
      </CollapsibleSection>
    </motion.div>
  )
}

import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'

import Button from '@/components/ui/Button'
import type { SalaryComponents } from '@/types/salary'
import { formatCurrency } from '@/lib/formatters'
import { selectFiscalYearStartMonth, usePreferencesStore } from '@/store/preferencesStore'

import { FieldLabel } from '@/pages/settings/sectionPrimitives'
import { inputClass } from '@/pages/settings/styles'
import { fyDisplayLabel } from './fyHelpers'

interface SalaryFieldsGridProps {
  fyKeys: string[]
  selectedFY: string
  fyIdx: number
  currentSalary: SalaryComponents
  cashEarnings: { annual: number; monthly: number }
  onPrev: () => void
  onNext: () => void
  onAddFY: () => void
  onAddEarlierFY: () => void
  onUpdateField: (field: keyof SalaryComponents, value: string) => void
}

const SALARY_FIELDS: Array<{
  key: keyof SalaryComponents
  label: string
  hint: string
  nullable: boolean
}> = [
  { key: 'base_salary_annual', label: 'Base Salary', hint: 'Annual, without employer PF', nullable: false },
  { key: 'hra_annual', label: 'HRA', hint: 'Annual, optional', nullable: true },
  { key: 'bonus_annual', label: 'Bonus', hint: 'Annual', nullable: false },
  { key: 'epf_monthly', label: 'Employee EPF Deduction', hint: 'Monthly; reduces cash, not taxable earnings', nullable: false },
  { key: 'nps_monthly', label: 'NPS', hint: 'Monthly, optional', nullable: true },
  { key: 'special_allowance_annual', label: 'Special Allowance', hint: 'Annual', nullable: false },
  { key: 'other_taxable_annual', label: 'Other Taxable', hint: 'Annual', nullable: false },
]

export function SalaryFieldsGrid(props: Readonly<SalaryFieldsGridProps>) {
  const {
    fyKeys,
    selectedFY,
    fyIdx,
    currentSalary,
    cashEarnings,
    onPrev,
    onNext,
    onAddFY,
    onAddEarlierFY,
    onUpdateField,
  } = props
  const fyStartMonth = usePreferencesStore(selectFiscalYearStartMonth)

  return (
    <div className="space-y-tile">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-sm font-semibold text-foreground">Salary Structure</h3>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button
            id="previous-salary-financial-year"
            type="button"
            variant="secondary"
            size="sm"
            onClick={onPrev}
            disabled={fyIdx <= 0}
            aria-label="Previous financial year"
            icon={<ChevronLeft className="w-4 h-4 text-foreground" />}
          />
          <span className="text-sm font-medium text-foreground min-w-[80px] text-center">
            {fyKeys.length > 0 ? fyDisplayLabel(selectedFY, fyStartMonth) : 'No FY'}
          </span>
          <Button
            id="next-salary-financial-year"
            type="button"
            variant="secondary"
            size="sm"
            onClick={onNext}
            disabled={fyIdx >= fyKeys.length - 1}
            aria-label="Next financial year"
            icon={<ChevronRight className="w-4 h-4 text-foreground" />}
          />
          <Button
            id="add-salary-financial-year"
            type="button"
            variant="secondary"
            size="sm"
            onClick={onAddFY}
            className="border-primary/20 bg-primary/10 text-primary hover:bg-primary/20"
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Add FY
          </Button>
          {fyKeys.length > 0 && (
            <Button
              id="add-earlier-salary-financial-year"
              type="button"
              variant="secondary"
              size="sm"
              onClick={onAddEarlierFY}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              Add earlier FY
            </Button>
          )}
        </div>
      </div>

      {fyKeys.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-tile">
            {SALARY_FIELDS.map((f) => (
              <div key={f.key}>
                <FieldLabel htmlFor={`salary-${f.key}`}>
                  {f.label}{' '}
                  <span className="text-muted-foreground font-normal">({f.hint})</span>
                </FieldLabel>
                <input
                  id={`salary-${f.key}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="100"
                  value={currentSalary[f.key] || ''}
                  onChange={(e) => onUpdateField(f.key, e.target.value)}
                  placeholder={f.nullable ? 'Optional' : '0'}
                  className={inputClass}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 px-4 py-4">
            <div>
              <p className="text-xs text-muted-foreground">Annual Cash Earnings (before deductions)</p>
              <p className="text-lg font-semibold text-foreground">{formatCurrency(cashEarnings.annual)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Monthly (pre-tax)</p>
              <p className="text-lg font-semibold text-foreground">{formatCurrency(cashEarnings.monthly)}</p>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

import PeriodListStepper from '@/components/shared/PeriodListStepper'
import { formatMonthKey } from '@/lib/dateUtils'

import type { CompareMode } from '../types'

interface PeriodSelectorProps {
  mode: CompareMode
  label: string
  monthOptions: string[]
  yearOptions: number[]
  fyOptions: string[]
  month: string
  year: number
  fy: string
  onMonth: (m: string) => void
  onYear: (y: number) => void
  onFy: (f: string) => void
}

/** One side of the comparison, stepping through months, years or fiscal years. */
export function PeriodSelector({
  mode, label, monthOptions, yearOptions, fyOptions,
  month, year, fy, onMonth, onYear, onFy,
}: Readonly<PeriodSelectorProps>) {
  if (mode === 'month') {
    return (
      <PeriodListStepper
        compact noun={label} value={month} onSelect={onMonth}
        options={monthOptions.map((key) => ({ value: key, label: formatMonthKey(key) }))}
      />
    )
  }
  if (mode === 'year') {
    return (
      <PeriodListStepper
        compact noun={label} value={String(year)} onSelect={(key) => onYear(Number(key))}
        options={yearOptions.map((key) => ({ value: String(key), label: String(key) }))}
      />
    )
  }
  return (
    <PeriodListStepper
      compact noun={label} value={fy} onSelect={onFy}
      options={fyOptions.map((key) => ({ value: key, label: key }))}
    />
  )
}

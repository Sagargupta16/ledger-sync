import PeriodListStepper from '@/components/shared/PeriodListStepper'

import { assessmentYearLabel } from '../foreignAssetsLabels'

interface YearPickerProps {
  years: number[]
  year: number | null
  currentYear: number
  onChange: (year: number) => void
}

/** Calendar-year window for Schedule FA, labelled with the return it belongs to. */
export default function YearPicker({ years, year, currentYear, onChange }: Readonly<YearPickerProps>) {
  return (
    <PeriodListStepper
      noun="calendar year"
      value={String(year ?? '')}
      onSelect={(key) => onChange(Number(key))}
      options={years.map((option) => ({
        value: String(option),
        label: `${option} (${assessmentYearLabel(option)}${option === currentYear ? ', in progress' : ''})`,
      }))}
    />
  )
}

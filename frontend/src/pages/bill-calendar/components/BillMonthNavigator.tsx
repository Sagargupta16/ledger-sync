import PeriodStepper from '@/components/shared/PeriodStepper'
import { Button } from '@/components/ui'

import { formatMonthYear } from '../billUtils'

interface BillMonthNavigatorProps {
  readonly viewYear: number
  readonly viewMonth: number
  readonly isCurrentViewToday: boolean
  readonly onPreviousMonth: () => void
  readonly onNextMonth: () => void
  readonly onToday: () => void
}

/**
 * Month switcher for the whole Bill Calendar page. The summary cards, the
 * calendar and the selected-day panel all follow the viewed month, so it lives
 * in the page's sticky toolbar rather than inside the calendar card.
 */
export default function BillMonthNavigator({
  viewYear,
  viewMonth,
  isCurrentViewToday,
  onPreviousMonth,
  onNextMonth,
  onToday,
}: BillMonthNavigatorProps) {
  return (
    <div className="flex items-center gap-2 xl:flex-row-reverse">
      <h2 className="sr-only">{formatMonthYear(viewYear, viewMonth)}</h2>
      <div className="pill-group min-w-0 flex-1 text-foreground sm:w-64 sm:flex-none">
        <PeriodStepper
          noun="month"
          label={formatMonthYear(viewYear, viewMonth)}
          onPrevious={onPreviousMonth}
          onNext={onNextMonth}
        />
      </div>
      {!isCurrentViewToday && (
        <Button type="button" variant="secondary" size="sm" onClick={onToday} className="rounded-full px-4">
          Today
        </Button>
      )}
    </div>
  )
}

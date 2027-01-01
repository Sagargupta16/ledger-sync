import { useId, useMemo } from 'react'

import { motion } from 'motion/react'

import { DURATION, EASING } from '@/constants/animations'
import { cn } from '@/lib/cn'
import type { AnalyticsViewMode } from '@/lib/dateUtils'
import { useMotionStore } from '@/store/motionStore'

import { periodKey, periodLabel, periodOptions, shiftPeriod } from './analyticsPeriods'
import PeriodStepper from './PeriodStepper'

interface AnalyticsTimeFilterProps {
  readonly viewMode: AnalyticsViewMode
  readonly onViewModeChange: (mode: AnalyticsViewMode) => void
  readonly currentYear: number
  readonly currentMonth: string
  readonly currentFY: string
  readonly onYearChange: (year: number) => void
  readonly onMonthChange: (month: string) => void
  readonly onFYChange: (fy: string) => void
  readonly minDate?: string // YYYY-MM-DD earliest transaction date
  readonly maxDate?: string // YYYY-MM-DD latest transaction date
  readonly fiscalYearStartMonth?: number
  readonly availableModes?: AnalyticsViewMode[]
}

const VIEW_MODES: readonly { value: AnalyticsViewMode; label: string; short?: string; noun: string }[] = [
  { value: 'all_time', label: 'All time', short: 'All', noun: '' },
  { value: 'fy', label: 'FY', noun: 'fiscal year' },
  { value: 'yearly', label: 'Year', noun: 'year' },
  { value: 'monthly', label: 'Month', noun: 'month' },
]

/** One control for the period: the chosen range holds its own arrows and its own list. */
export default function AnalyticsTimeFilter({
  viewMode, onViewModeChange, currentYear, currentMonth, currentFY,
  onYearChange, onMonthChange, onFYChange,
  minDate, maxDate, fiscalYearStartMonth = 4, availableModes,
}: AnalyticsTimeFilterProps) {
  const thumbId = useId()
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const position = useMemo(
    () => ({ viewMode, currentYear, currentMonth, currentFY, fiscalYearStartMonth }),
    [viewMode, currentYear, currentMonth, currentFY, fiscalYearStartMonth],
  )
  // Without known data dates every step is allowed and there is no list.
  const options = useMemo(
    () => (viewMode !== 'all_time' && minDate && maxDate ? periodOptions(position, minDate, maxDate) : undefined),
    [viewMode, position, minDate, maxDate],
  )
  const current = periodKey(position)

  const select = (key: string) => {
    if (viewMode === 'yearly') onYearChange(Number(key))
    else if (viewMode === 'monthly') onMonthChange(key)
    else onFYChange(key)
  }
  const stepper = (steps: number) => {
    const target = shiftPeriod(current, steps, position)
    if (!target || (options && !options.some(({ value }) => value === target))) return undefined
    return () => select(target)
  }

  const modes = availableModes ? VIEW_MODES.filter(({ value }) => availableModes.includes(value)) : VIEW_MODES
  const thumb = (
    <motion.span
      aria-hidden="true"
      layoutId={reduced ? undefined : thumbId}
      className="pill-thumb"
      initial={false}
      transition={{ duration: reduced ? 0 : DURATION.quick, ease: EASING.cinematic }}
    />
  )

  return (
    <fieldset className="pill-group flex w-full min-w-0 sm:w-fit">
      <legend className="sr-only">Time range</legend>
      {modes.map(({ value, label, short, noun }) => {
        const active = viewMode === value
        if (active && value !== 'all_time') {
          return (
            <div key={value} role="group" aria-label={`${label}, selected`} className="relative isolate min-w-0 flex-auto text-background sm:flex-none">
              {thumb}
              <div className="relative">
                <PeriodStepper
                  noun={noun}
                  label={periodLabel(current, value)}
                  options={options}
                  value={current}
                  onSelect={select}
                  onPrevious={stepper(-1)}
                  onNext={stepper(1)}
                />
              </div>
            </div>
          )
        }
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            aria-label={label}
            onClick={() => onViewModeChange(value)}
            className={cn(
              'pill-option relative isolate min-h-11 min-w-11 flex-auto touch-manipulation px-2.5 text-sm font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] sm:flex-none sm:px-4 lg:pointer-fine:min-h-9',
              !active && 'hover:bg-[var(--overlay-2)]',
            )}
          >
            {active && thumb}
            <span className={cn('relative', short && 'max-sm:hidden')}>{label}</span>
            {short && <span className="relative sm:hidden">{short}</span>}
          </button>
        )
      })}
    </fieldset>
  )
}

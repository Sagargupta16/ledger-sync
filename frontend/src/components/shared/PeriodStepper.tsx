import { ChevronDown, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'

import { DURATION, EASING } from '@/constants/animations'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'

export interface PeriodOption {
  readonly value: string
  readonly label: string
}

interface PeriodStepperProps {
  /** What one step moves by, for the button names: "month", "fiscal year". */
  readonly noun: string
  readonly label: string
  /** Every period there is data for; with it the label opens a list to jump to any of them. */
  readonly options?: readonly PeriodOption[]
  readonly value?: string
  readonly onSelect?: (value: string) => void
  /** Left out at the first or last period. */
  readonly onPrevious?: () => void
  readonly onNext?: () => void
  /** No arrows on a phone; the list still opens. */
  readonly compact?: boolean
}

function StepButton({ icon: Icon, label, onClick, compact }: Readonly<{ icon: LucideIcon; label: string; onClick?: () => void; compact?: boolean }>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={!onClick}
      onClick={onClick}
      className={cn('flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-full transition-colors enabled:hover:bg-current/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-30 lg:pointer-fine:size-9', compact && 'max-sm:hidden')}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  )
}

const MONTH_KEY = /^\d{4}-\d{2}$/

/** Years of months get a heading each; years and fiscal years are one short list. */
function PeriodOptions({ options }: Readonly<{ options: readonly PeriodOption[] }>) {
  const items = (list: readonly PeriodOption[]) =>
    list.map(({ value, label }) => <option key={value} value={value}>{label}</option>)
  if (!options.every(({ value }) => MONTH_KEY.test(value))) return items(options)
  const years = [...new Set(options.map(({ value }) => value.slice(0, 4)))]
  return years.map((year) => (
    <optgroup key={year} label={year}>{items(options.filter(({ value }) => value.startsWith(year)))}</optgroup>
  ))
}

/** Arrows around the chosen period. It takes the text color of whatever it sits on. */
export default function PeriodStepper({ noun, label, options, value, onSelect, onPrevious, onNext, compact }: PeriodStepperProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const canJump = Boolean(onSelect && options && options.length > 1)
  return (
    <div className="relative flex min-w-0 items-center">
      <StepButton icon={ChevronLeft} label={`Previous ${noun}`} onClick={onPrevious} compact={compact} />
      <span className="relative flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-full px-1 text-sm font-medium whitespace-nowrap tabular-nums has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--focus-ring)] lg:pointer-fine:min-h-9">
        <motion.span
          key={label}
          aria-live="polite"
          initial={reduced ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : DURATION.quick, ease: EASING.cinematic }}
        >
          {label}
        </motion.span>
        {canJump && (
          <>
            <ChevronDown className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
            {/* The native list: a wheel on phones, type-to-find on a keyboard. */}
            <select
              aria-label={`Choose ${noun}`}
              value={value}
              onChange={(event) => onSelect?.(event.target.value)}
              className="absolute inset-0 size-full cursor-pointer bg-surface-1 text-foreground opacity-0"
            >
              <PeriodOptions options={options ?? []} />
            </select>
          </>
        )}
      </span>
      <StepButton icon={ChevronRight} label={`Next ${noun}`} onClick={onNext} compact={compact} />
    </div>
  )
}

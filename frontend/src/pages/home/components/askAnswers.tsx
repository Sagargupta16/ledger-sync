import { motion } from 'motion/react'

import { EASING } from '@/constants/animations'

import { SAMPLE_FLOW, SAMPLE_INCOME, SAMPLE_MONTHS, formatInr } from '../sampleData'
import { GrowthArea } from './GrowthArea'

interface AnswerProps {
  readonly reduce: boolean
}

const grow = (reduce: boolean, order: number) => ({
  transition: { delay: reduce ? 0 : 0.1 + order * 0.08, duration: reduce ? 0 : 0.7, ease: EASING.cinematic },
})

/** Where one month's income went, biggest first. */
export function SplitAnswer({ reduce }: AnswerProps) {
  return (
    <ul className="space-y-3">
      {SAMPLE_FLOW.map((branch, i) => (
        <li key={branch.key}>
          <p className="mb-1.5 flex justify-between gap-3 text-sm">
            <span className="text-muted-foreground">{branch.label}</span>
            <span className="font-semibold tabular-nums text-foreground">{formatInr(branch.value)}</span>
          </p>
          <div className="h-3 rounded-full bg-[var(--overlay-3)]">
            <motion.div
              className="h-full origin-left rounded-full"
              style={{ width: `${(branch.value / SAMPLE_INCOME) * 100}%`, backgroundColor: branch.color }}
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              {...grow(reduce, i)}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

const PEAK = Math.max(...SAMPLE_MONTHS.map((month) => month.spending))

/** Spending by month with the peak picked out. */
export function MonthsAnswer({ reduce }: AnswerProps) {
  return (
    <ol className="grid h-52 grid-cols-6 items-end gap-2 sm:gap-3">
      {SAMPLE_MONTHS.map((month, i) => {
        const peak = month.spending === PEAK
        return (
          <li key={month.month} className="flex h-full flex-col justify-end gap-2 text-center text-sm">
            <span className={`tabular-nums ${peak ? 'font-semibold text-foreground' : 'sr-only'}`}>
              {formatInr(month.spending)}
            </span>
            <motion.span
              className={`block w-full origin-bottom rounded-xl ${peak ? 'bg-[var(--color-fill-amber)]' : 'bg-[var(--overlay-5)]'}`}
              style={{ height: `${(month.spending / PEAK) * 72}%` }}
              initial={reduce ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              {...grow(reduce, i)}
              aria-hidden="true"
            />
            <span className={peak ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{month.month}</span>
          </li>
        )
      })}
    </ol>
  )
}

export function GrowthAnswer({ reduce }: AnswerProps) {
  return <GrowthArea show reduce={reduce} className="h-40" />
}

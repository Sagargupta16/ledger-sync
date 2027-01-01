import { motion } from 'motion/react'

import ProgressBar from '@/components/shared/ProgressBar'
import { EASING } from '@/constants/animations'
import { colors } from '@/constants/colors'

import { SAMPLE_TAX, formatInr } from '../sampleData'
import { GrowthArea } from './GrowthArea'

export interface ArtProps {
  readonly show: boolean
  readonly reduce: boolean
}

/** The sample month against the 50/30/20 rule; tax counts as a need. */
const RULE = [
  { label: 'Needs', share: 39, target: 50, color: colors.app.blue },
  { label: 'Wants', share: 12, target: 30, color: colors.app.orange },
  { label: 'Savings', share: 49, target: 20, color: colors.app.green },
]

export function SpendingArt() {
  return (
    <ul className="space-y-4">
      {RULE.map((row) => (
        <li key={row.label}>
          <p className="mb-1.5 flex justify-between text-sm">
            <span className="text-muted-foreground">{row.label}</span>
            <span className="font-semibold tabular-nums text-foreground">{row.share}%</span>
          </p>
          <ProgressBar value={row.share} target={row.target} color={row.color} height={12} ariaLabel={`${row.label}: ${row.share}% of income, the rule says ${row.target}%`} />
        </li>
      ))}
    </ul>
  )
}

const REGIMES = [
  { label: 'New regime', tax: SAMPLE_TAX.newRegime, className: 'bg-primary text-primary-foreground' },
  { label: 'Old regime', tax: SAMPLE_TAX.oldRegime, className: 'bg-[var(--overlay-5)] text-foreground' },
]

export function TaxArt({ show, reduce }: ArtProps) {
  return (
    <div className="space-y-2.5">
      {REGIMES.map((regime, i) => (
        <motion.div
          key={regime.label}
          className={`flex min-h-14 flex-wrap items-center justify-between gap-x-3 overflow-hidden rounded-full px-5 py-2 ${regime.className}`}
          style={{ width: `${Math.max(62, (regime.tax / SAMPLE_TAX.oldRegime) * 100)}%` }}
          initial={reduce ? false : { clipPath: 'inset(0 100% 0 0 round 999px)' }}
          animate={{ clipPath: show ? 'inset(0 0% 0 0 round 999px)' : 'inset(0 100% 0 0 round 999px)' }}
          transition={{ delay: 0.15 + i * 0.12, duration: 0.9, ease: EASING.cinematic }}
        >
          <span className="text-sm font-medium">{regime.label}</span>
          <span className="text-base font-semibold tabular-nums">{formatInr(regime.tax)}</span>
        </motion.div>
      ))}
      <p className="pt-2 text-sm text-muted-foreground">
        Tax on a ₹24 lakh salary, FY 2026-27. The old regime here claims ₹1.5 lakh of 80C.
      </p>
    </div>
  )
}

export function InvestmentArt({ show, reduce }: ArtProps) {
  return <GrowthArea show={show} reduce={reduce} className="h-32" />
}

const DUE: Readonly<Record<number, { label: string; color: string }>> = {
  5: { label: 'Rent', color: colors.app.blue },
  12: { label: 'Card', color: colors.app.red },
  20: { label: 'SIP', color: colors.app.green },
}
/** September 2026 starts on a Tuesday; weeks run from Monday. */
const MONTH_DAYS = Array.from({ length: 30 }, (_, i) => i + 1)

export function BillsArt({ show, reduce }: ArtProps) {
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
        {MONTH_DAYS.map((day) => {
          const due = DUE[day]
          return (
            <motion.span
              key={day}
              className={`grid aspect-square place-items-center rounded-full text-xs tabular-nums ${due ? 'font-semibold text-white' : 'bg-[var(--overlay-2)] text-text-tertiary'} ${day === 1 ? 'col-start-2' : ''}`}
              style={due ? { backgroundColor: due.color } : undefined}
              initial={reduce ? false : { scale: 0 }}
              animate={{ scale: show ? 1 : 0 }}
              transition={{ delay: due ? 0.6 : day * 0.012, type: 'spring', stiffness: 380, damping: due ? 14 : 30 }}
            >
              {day}
            </motion.span>
          )
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {Object.entries(DUE).map(([day, due]) => (
          <li key={day} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: due.color }} aria-hidden="true" />
            {due.label}, {day} Sep
          </li>
        ))}
      </ul>
    </div>
  )
}

const SAVED = 216_000
const GOAL = 300_000
const ARC = 'M20 110A90 90 0 0 1 200 110'

export function GoalsArt({ show, reduce }: ArtProps) {
  return (
    <div className="relative mx-auto max-w-64 text-center">
      <svg viewBox="0 0 220 124" className="w-full" role="img" aria-label={`Emergency fund: ${formatInr(SAVED)} of ${formatInr(GOAL)}`}>
        <path d={ARC} fill="none" stroke="var(--overlay-4)" strokeWidth={22} strokeLinecap="round" />
        <motion.path
          d={ARC}
          fill="none"
          stroke="var(--color-app-purple)"
          strokeWidth={22}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: show ? SAVED / GOAL : 0 }}
          transition={{ delay: 0.2, duration: 1.3, ease: EASING.cinematic }}
        />
      </svg>
      <p className="-mt-12 text-4xl font-semibold tracking-tight tabular-nums text-foreground">{(SAVED / GOAL) * 100}%</p>
      <p className="mt-4 text-sm font-medium text-foreground">Emergency fund</p>
      <p className="mt-0.5 text-sm tabular-nums text-muted-foreground">{formatInr(SAVED)} of {formatInr(GOAL)}</p>
    </div>
  )
}

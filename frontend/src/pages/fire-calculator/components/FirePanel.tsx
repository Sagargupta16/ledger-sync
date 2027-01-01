import { motion } from 'motion/react'
import { CalendarClock, Flame, PiggyBank, Sailboat } from 'lucide-react'

import MetricCard from '@/components/shared/MetricCard'
import { formatCurrency, formatCurrencyShort, formatPercent } from '@/lib/formatters'
import { fadeUpItem } from '@/constants/animations'

import type { FireAssumptions } from '../useFireCalculator'
import FireVariants from './FireVariants'
import SliderInput from './SliderInput'

function savingsRateSubtitle(rate: number): string {
  if (rate >= 50) return 'FIRE-ready pace'
  if (rate >= 20) return 'Good, increase for FIRE'
  return 'Needs improvement'
}

function formatYearsToFIRE(years: number): string {
  return years === Infinity ? 'N/A' : `${years.toFixed(1)} yrs`
}

/** The deterministic FIRE tab: corpus targets, the variant ladder and its sliders. */
export default function FirePanel({ fire }: Readonly<{ fire: FireAssumptions }>) {
  const { swr, realReturn, yearsToRetire, baristaMonthlyIncome, result: fireResult } = fire
  return (
    <div role="tabpanel" id="fire-panel" aria-labelledby="fire-tab" className="space-y-tile">
      {/* FIRE Metrics */}
      <motion.div variants={fadeUpItem} className="grid grid-cols-1 gap-tile min-[375px]:grid-cols-2 lg:grid-cols-4">
        <MetricCard hero title="FIRE Number" value={formatCurrency(fireResult.fireNumber)} icon={Flame} color="red" subtitle={`At ${swr}% SWR`} />
        <MetricCard title="Years to FIRE" value={formatYearsToFIRE(fireResult.yearsToFIRE)} icon={CalendarClock} color="orange" subtitle={`At ${realReturn}% real return`} />
        <MetricCard title="Coast FIRE" value={formatCurrency(fireResult.coastFIRE)} icon={Sailboat} color="teal" subtitle="Amount needed today" />
        <MetricCard title="Savings Rate" value={formatPercent(fireResult.currentSavingsRate)} icon={PiggyBank} color="green" subtitle={`Before investment losses · ${savingsRateSubtitle(fireResult.currentSavingsRate)}`} />
      </motion.div>

      {/* One scale for the four tiers and today's portfolio, so the distance left to each reads directly. */}
      <motion.div variants={fadeUpItem} className="ledger-panel p-panel">
        <h3 className="text-panel-title mb-4">FIRE Variants</h3>
        <FireVariants result={fireResult} baristaMonthlyIncome={baristaMonthlyIncome} currentPortfolio={fire.currentPortfolio} />
      </motion.div>

      {/* FIRE Sliders */}
      <motion.div variants={fadeUpItem} className="ledger-panel p-panel">
        <h3 className="text-panel-title mb-4">Adjust Assumptions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 gap-tile">
          <SliderInput id="fire-swr" label="Safe Withdrawal Rate" value={swr} min={2} max={5} step={0.5} unit="%" valueText={`${swr} percent`} onChange={fire.setSwr} />
          <SliderInput id="fire-return" label="Real Return (post-inflation)" value={realReturn} min={2} max={12} step={0.5} unit="%" valueText={`${realReturn} percent`} onChange={fire.setRealReturn} />
          <SliderInput id="fire-years" label="Years to retirement (Coast FIRE)" value={yearsToRetire} min={5} max={40} step={1} unit=" yrs" valueText={`${yearsToRetire} years`} onChange={fire.setYearsToRetire} />
          <SliderInput
            id="fire-barista"
            label="Barista / Part-time income"
            value={baristaMonthlyIncome}
            min={0}
            max={200_000}
            step={5_000}
            unit="/mo"
            displayText={`${formatCurrencyShort(baristaMonthlyIncome)}/mo`}
            valueText={`${formatCurrency(baristaMonthlyIncome)} per month`}
            onChange={fire.setBaristaMonthlyIncome}
          />
        </div>
        <p className="text-xs text-text-tertiary mt-4">
          India defaults: 3% SWR (higher inflation vs 4% US rule), 6% real return (12% nominal - 6% inflation).
          Set a non-zero barista income to see how much smaller your corpus needs to be with part-time work.
        </p>
      </motion.div>
    </div>
  )
}

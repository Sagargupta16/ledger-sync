import { motion } from 'motion/react'
import { Coins, Landmark, Repeat, TrendingUp } from 'lucide-react'

import StandardAreaChart from '@/components/analytics/StandardAreaChart'
import MetricCard from '@/components/shared/MetricCard'
import { formatCurrency, formatCurrencyShort } from '@/lib/formatters'
import { rawColors } from '@/constants/colors'
import { fadeUpItem } from '@/constants/animations'

import type { RetirementAssumptions } from '../useFireCalculator'
import SliderInput from './SliderInput'

/** The deterministic Retirement tab: required corpus, SIP, the growth chart and its sliders. */
export default function RetirementPanel({ retirement }: Readonly<{ retirement: RetirementAssumptions }>) {
  const { swr, inflation, expectedReturn, retirementYears, result: retirementResult } = retirement
  return (
    <div role="tabpanel" id="retirement-panel" aria-labelledby="retirement-tab" className="space-y-tile">
      {/* Retirement Metrics */}
      <motion.div variants={fadeUpItem} className="grid grid-cols-1 gap-tile min-[375px]:grid-cols-2 lg:grid-cols-4">
        <MetricCard hero title="Required Corpus" value={formatCurrency(retirementResult.requiredCorpus)} icon={Landmark} color="blue" subtitle={`In ${retirementYears} years, at ${swr}% withdrawal`} />
        <MetricCard title="Monthly SIP Needed" value={formatCurrency(retirementResult.monthlySIP)} icon={Repeat} color="green" subtitle={`At ${expectedReturn}% return`} />
        <MetricCard title="Future Monthly Expense" value={formatCurrency(retirementResult.monthlyExpenseAtRetirement)} icon={TrendingUp} color="red" subtitle={`At ${inflation}% inflation`} />
        <MetricCard title="Lump Sum Today" value={formatCurrency(retirementResult.lumpSumToday)} icon={Coins} color="purple" subtitle="One-time investment alternative" />
      </motion.div>

      {/* Projection Chart */}
      {retirementResult.projectionData.length > 0 && (
        <motion.div variants={fadeUpItem} className="ledger-panel p-panel">
          <h3 className="text-panel-title mb-4">Corpus Growth Projection</h3>
          <StandardAreaChart
            data={retirementResult.projectionData}
            dataKey="year"
            height={320}
            xTickFormatter={(v) => `Yr ${v}`}
            tooltipLabelFormatter={(v) => `Year ${v}`}
            tooltipFormatter={formatCurrencyShort}
            ariaLabel={`Projected retirement corpus growth over ${retirementYears} years, comparing total corpus against amount contributed`}
            areas={[
              { key: 'corpus', color: rawColors.app.blue, label: 'Total Corpus' },
              {
                key: 'contributed',
                color: rawColors.app.green,
                label: 'Contributed',
                strokeDasharray: '4 4',
              },
            ]}
          />
        </motion.div>
      )}

      {/* Retirement Sliders */}
      <motion.div variants={fadeUpItem} className="ledger-panel p-panel">
        <h3 className="text-panel-title mb-4">Adjust Assumptions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4 gap-tile">
          <SliderInput id="ret-inflation" label="Inflation Rate" value={inflation} min={3} max={10} step={0.5} unit="%" valueText={`${inflation} percent`} onChange={retirement.setInflation} />
          <SliderInput id="ret-return" label="Expected Return" value={expectedReturn} min={6} max={18} step={0.5} unit="%" valueText={`${expectedReturn} percent`} onChange={retirement.setExpectedReturn} />
          <SliderInput id="ret-years" label="Years to Retirement" value={retirementYears} min={5} max={40} step={1} unit=" yrs" valueText={`${retirementYears} years`} onChange={retirement.setRetirementYears} />
        </div>
        <p className="text-xs text-text-tertiary mt-4">
          Indian defaults: 6.5% inflation (CPI avg), 12% equity return (Nifty 50 long-term CAGR).
          The {swr}% withdrawal rate is the one set on the FIRE tab.
        </p>
      </motion.div>
    </div>
  )
}

import { CreditCard, PiggyBank, Wallet } from 'lucide-react'

import type { useTrendsForecasts } from '../useTrendsForecasts'

import TrendCard from './TrendCard'

type TrendMetrics = ReturnType<typeof useTrendsForecasts>['metrics']

interface TrendSummaryGridProps {
  readonly metrics: TrendMetrics
  readonly isLoading: boolean
  readonly hasData: boolean
}

export default function TrendSummaryGrid({
  metrics,
  isLoading,
  hasData,
}: TrendSummaryGridProps) {
  return (
    <div className="tile-row lg:grid-cols-3">
      <TrendCard
        metrics={metrics.spending}
        icon={CreditCard}
        iconBgClass="bg-app-red/20"
        iconColorClass="text-app-red"
        label="Spending Trend"
        isPositiveGood={false}
        isLoading={isLoading}
        hasData={hasData}
      />
      <TrendCard
        metrics={metrics.income}
        icon={Wallet}
        iconBgClass="bg-app-green/20"
        iconColorClass="text-app-green"
        label="Income Trend"
        isPositiveGood
        isLoading={isLoading}
        hasData={hasData}
      />
      <TrendCard
        metrics={metrics.savings}
        icon={PiggyBank}
        iconBgClass="bg-app-blue/10"
        iconColorClass="text-app-blue"
        label="Savings Trend"
        isPositiveGood
        isLoading={isLoading}
        hasData={hasData}
        valueClassName={metrics.savings.current >= 0 ? 'text-foreground' : 'text-app-red'}
        averageClassName={metrics.savings.average >= 0 ? 'text-foreground' : 'text-app-red'}
        secondStatLabel="Best Month"
        secondStatClassName="text-app-green"
        className="ink-surface"
      />
    </div>
  )
}

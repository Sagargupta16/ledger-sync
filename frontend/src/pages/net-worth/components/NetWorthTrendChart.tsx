import { useState } from 'react'
import { BarChart3, Layers, Sparkles } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import { ChartSkeleton } from '@/components/shared/LoadingSkeleton'
import ChartSection from '@/components/ui/ChartSection'
import ViewSwitch from '@/components/ui/ViewSwitch'

import MilestonesPanel from './MilestonesPanel'
import { getNetWorthChartView, type NetWorthTrendChartProps } from './netWorthChartView'
import { NetWorthSeriesView } from './NetWorthSeriesView'

const VIEWS = [
  { value: 'trend', label: 'Trend' },
  { value: 'projection', label: 'Projection' },
  { value: 'milestones', label: 'Milestones' },
  { value: 'types', label: 'By type' },
] as const

type NetWorthView = (typeof VIEWS)[number]['value']

const DESCRIPTIONS: Record<NetWorthView, string> = {
  trend: 'Cumulative income less expenses through each date.',
  projection: 'The trend carried forward from your average monthly saving.',
  milestones: 'Targets reached, and when the next ones are expected.',
  types: 'The trend split by the mix of your accounts today.',
}

function initialView({ showProjection, showStacked }: NetWorthTrendChartProps): NetWorthView {
  if (showStacked) return 'types'
  return showProjection ? 'projection' : 'trend'
}

export function NetWorthTrendChart(props: Readonly<NetWorthTrendChartProps>) {
  const { isLoading, filteredNetWorthData, setShowStacked, setShowProjection, monthlyGrowth, anchor, milestoneRows } = props
  const [view, setView] = useState<NetWorthView>(() => initialView(props))

  const changeView = (next: NetWorthView) => {
    setView(next)
    setShowProjection(next === 'projection')
    setShowStacked(next === 'types')
  }

  const body = () => {
    if (isLoading) return <ChartSkeleton />
    if (view === 'milestones') {
      return (
        <MilestonesPanel
          rows={milestoneRows ?? []}
          currentNetWorth={anchor?.netWorth ?? 0}
          anchorDate={anchor?.date ?? null}
          monthlyGrowth={monthlyGrowth}
          savingsGrowth={props.savingsGrowth}
        />
      )
    }
    if (filteredNetWorthData.length === 0) {
      return (
        <EmptyState
          icon={BarChart3}
          title="No data available"
          description="Upload your transaction data to track net worth over time."
          actionLabel="Upload Data"
          actionHref="/upload"
          variant="chart"
        />
      )
    }
    if (view === 'projection' && monthlyGrowth <= 0) {
      return <EmptyState icon={Sparkles} title="No projection yet" description="A projection needs a positive average monthly saving." variant="chart" />
    }
    if (view === 'types' && !getNetWorthChartView(props).stackedAllowed) {
      return <EmptyState icon={Layers} title="No split by type" description="Not available in this range: it needs asset categories and a net worth that stays above zero." variant="chart" />
    }
    return <NetWorthSeriesView {...props} />
  }

  return (
    <ChartSection
      titleId="net-worth-trend-title"
      title="Net Worth Trend"
      description={DESCRIPTIONS[view]}
      headerClassName="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      action={<ViewSwitch options={VIEWS} value={view} onChange={changeView} />}
    >
      {body()}
    </ChartSection>
  )
}

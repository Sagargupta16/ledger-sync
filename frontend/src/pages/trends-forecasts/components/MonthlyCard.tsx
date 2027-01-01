import { useState, type ComponentProps } from 'react'

import ChartSection from '@/components/ui/ChartSection'
import ViewSwitch from '@/components/ui/ViewSwitch'

import MonthlyBreakdownTable from './MonthlyBreakdownTable'
import MonthlyTrendSection from './MonthlyTrendSection'

const VIEWS = [
  { value: 'charts', label: 'Charts' },
  { value: 'table', label: 'Table' },
] as const

type MonthlyView = (typeof VIEWS)[number]['value']

type MonthlyCardProps = ComponentProps<typeof MonthlyTrendSection> &
  Pick<ComponentProps<typeof MonthlyBreakdownTable>, 'chartData'>

/** The same months drawn as charts or listed as a table. */
export default function MonthlyCard({ chartData, ...charts }: MonthlyCardProps) {
  const [view, setView] = useState<MonthlyView>('charts')
  return (
    <ChartSection
      titleId="income-expense-trends-title"
      title="Income & Expense Trends"
      description={view === 'charts'
        ? `Monthly breakdown with ${charts.rollingAvgMonths}-month rolling averages`
        : 'Month by month, completed months only'}
      headerClassName="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      action={<ViewSwitch options={VIEWS} value={view} onChange={setView} />}
    >
      {view === 'charts'
        ? <MonthlyTrendSection {...charts} />
        : <MonthlyBreakdownTable isLoading={charts.isLoading} chartData={chartData} periodNote={charts.periodNote} />}
    </ChartSection>
  )
}

import { useState } from 'react'

import { TrendingUp } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/LoadingSkeleton'
import { Button, DataTable, type DataTableColumn } from '@/components/ui'
import { formatMonthKey } from '@/lib/dateUtils'
import { formatCurrency, formatPercent } from '@/lib/formatters'

import type { MonthlyTrendRow } from '../types'

/** Months listed before "Show all". */
const RECENT = 8

interface Props {
  readonly isLoading: boolean
  /** Every complete month of the selected range, oldest first. */
  readonly chartData: readonly MonthlyTrendRow[]
}

const COLUMNS: DataTableColumn<MonthlyTrendRow>[] = [
  {
    key: 'month',
    header: 'Month',
    sortable: true,
    mobilePrimary: true,
    cell: (row) => <span className="font-medium text-foreground">{formatMonthKey(row.month)}</span>,
  },
  {
    key: 'income',
    header: 'Income',
    align: 'right',
    sortable: true,
    cell: (row) => (
      <span className="ledger-figure text-app-green">{formatCurrency(row.income)}</span>
    ),
  },
  {
    key: 'expenses',
    header: 'Spending',
    align: 'right',
    sortable: true,
    cell: (row) => (
      <span className="ledger-figure text-app-red">{formatCurrency(row.expenses)}</span>
    ),
  },
  {
    key: 'surplus',
    header: 'Savings',
    align: 'right',
    sortable: true,
    cell: (row) => (
      <span
        className={`ledger-figure font-bold ${
          row.surplus >= 0 ? 'text-app-blue' : 'text-app-red'
          }`}
      >
        {formatCurrency(row.surplus)}
      </span>
    ),
  },
  {
    key: 'rawSavingsRate',
    header: 'Savings Rate',
    align: 'right',
    sortable: true,
    sortValue: (row) => row.rawSavingsRate ?? Number.MIN_SAFE_INTEGER,
    cell: (row) => (
      <span
        className={`ledger-figure ${
          row.rawSavingsRate !== null && row.rawSavingsRate < 0 ? 'text-app-red' : 'text-foreground'
          }`}
      >
        {row.rawSavingsRate === null ? '--' : formatPercent(row.rawSavingsRate)}
      </span>
    ),
  },
]

export default function MonthlyBreakdownTable({ isLoading, chartData }: Readonly<Props>) {
  const [showAll, setShowAll] = useState(false)
  const rows = showAll ? chartData : chartData.slice(-RECENT)
  const count = `${rows.length} complete ${rows.length === 1 ? 'month' : 'months'}`
  return (
    <section
      className="ledger-panel min-w-0 p-panel [&_thead_button]:min-h-11"
      aria-labelledby="monthly-breakdown-title"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 id="monthly-breakdown-title" className="text-panel-title text-foreground">
            Month-on-Month Breakdown
          </h2>
          {rows.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              {rows.length < chartData.length ? `The last ${count}` : `All ${count} in this range`}
            </p>
          )}
        </div>
        {chartData.length > RECENT && (
          <Button variant="secondary" size="sm" aria-expanded={showAll} onClick={() => setShowAll((open) => !open)}>
            {showAll ? `Show last ${RECENT}` : `Show all ${chartData.length}`}
          </Button>
        )}
      </div>
      {isLoading && <TableSkeleton rows={5} />}
      {!isLoading && chartData.length > 0 && (
        <DataTable<MonthlyTrendRow>
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => row.month}
          initialSort={{ key: 'month', dir: 'desc' }}
          ariaLabel="Month on month breakdown"
          mobileCards
        />
      )}
      {!isLoading && chartData.length === 0 && (
        <EmptyState
          icon={TrendingUp}
          title="No data available"
          description="Monthly breakdown will appear here once you have transactions."
          variant="compact"
        />
      )}
    </section>
  )
}

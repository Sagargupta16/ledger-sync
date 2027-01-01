import { CheckCircle2, Circle, Target } from 'lucide-react'

import { DataTable, type DataTableColumn } from '@/components/ui'
import { formatMonthKey, getTodayKey } from '@/lib/dateUtils'
import { formatCurrency } from '@/lib/formatters'

import { formatMonthsAway } from '../milestoneStairs'
import type { MilestoneRow } from '../netWorthProjection'

function StatusCell({ row }: Readonly<{ row: MilestoneRow }>) {
  if (row.status === 'achieved' && row.stableSince !== null) {
    return (
      <span className="inline-flex items-center gap-1.5 text-app-green text-sm">
        <CheckCircle2 className="w-4 h-4" aria-hidden />
        Stable
      </span>
    )
  }
  if (row.status === 'achieved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-app-yellow text-sm">
        <Circle className="w-4 h-4" aria-hidden />
        Dipped below
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground text-sm">
      <Target className="w-4 h-4" aria-hidden />
      Upcoming
    </span>
  )
}

const buildColumns = (anchorMonth: string): DataTableColumn<MilestoneRow>[] => [
  {
    key: 'label',
    header: 'Target',
    mobilePrimary: true,
    cell: (row) => (
      <div>
        <div className="font-semibold text-foreground">{row.label}</div>
        <div className="ledger-figure text-xs text-muted-foreground">
          {formatCurrency(row.value)}
        </div>
      </div>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    mobileLabel: 'Status',
    cell: (row) => <StatusCell row={row} />,
  },
  {
    key: 'firstReached',
    header: 'First Reached',
    align: 'right',
    mobileLabel: 'First reached',
    cell: (row) => {
      if (row.date === null || row.status !== 'achieved') {
        return <span className="text-muted-foreground">-</span>
      }
      return (
        <span className="text-sm font-medium text-app-green">
          {formatMonthKey(row.date)}
        </span>
      )
    },
  },
  {
    key: 'stableSince',
    header: 'Stable Since',
    align: 'right',
    mobileLabel: 'Stable since',
    cell: (row) => {
      if (row.stableSince === null) {
        return <span className="text-muted-foreground">-</span>
      }
      return (
        <span className="text-sm font-medium text-app-green">
          {formatMonthKey(row.stableSince)}
        </span>
      )
    },
  },
  {
    key: 'expectedToReach',
    header: 'Expected to Reach',
    align: 'right',
    mobileLabel: 'Expected',
    cell: (row) => {
      if (row.status === 'achieved') {
        return <span className="text-muted-foreground">-</span>
      }
      if (row.date === null) {
        return <span className="text-muted-foreground text-xs">need positive growth</span>
      }
      const away = formatMonthsAway(anchorMonth, row.date.slice(0, 7))
      return (
        <div className="text-right">
          <div className="text-sm font-semibold text-app-blue">
            {formatMonthKey(row.date)}
          </div>
          <div className="text-xs text-muted-foreground">
            {away === 'this month' ? away : `in ${away}`}
          </div>
        </div>
      )
    },
  },
]

/** Every milestone with its dates, for the reader who wants the exact months behind the staircase. */
export default function MilestonesTable({ rows, anchorDate }: Readonly<{ rows: readonly MilestoneRow[]; anchorDate: string | null }>) {
  return (
    <DataTable<MilestoneRow>
      columns={buildColumns((anchorDate ?? getTodayKey()).slice(0, 7))}
      rows={rows}
      rowKey={(row) => String(row.value)}
      rowClassName={(row) => {
        if (row.stableSince !== null) return 'opacity-100'
        if (row.status === 'achieved') return 'opacity-85'
        return 'opacity-75'
      }}
      ariaLabel="Net worth milestones"
      mobileCards
    />
  )
}

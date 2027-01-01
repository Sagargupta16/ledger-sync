import { useState } from 'react'

import { motion } from 'motion/react'

import DataTable, { type DataTableColumn } from '@/components/ui/DataTable'
import ViewSwitch from '@/components/ui/ViewSwitch'
import { formatCurrency, formatPercent, percentChange } from '@/lib/formatters'

import type { PeriodSummary, CategoryDelta } from '../types'
import { changeBadgeClass, changeTone } from '../utils'
import { CategorySlopeChart } from './CategorySlopeChart'
import { ChangeIcon } from './ChangeIcon'
import { ComparisonDumbbell } from './ComparisonDumbbell'

interface CategorySectionProps {
  title: string
  deltas: CategoryDelta[]
  periodA: PeriodSummary
  periodB: PeriodSummary
  invertChange?: boolean
  /** Offers the same categories as a rank chart beside the table. */
  withRanks?: boolean
  delay: number
}

const VIEWS = [
  { value: 'table', label: 'Table' },
  { value: 'ranks', label: 'Ranks' },
] as const

interface CategoryColumnsOptions {
  axisMax: number
  periodA: PeriodSummary
  periodB: PeriodSummary
  invertChange?: boolean
}

function buildCategoryColumns({
  axisMax,
  periodA,
  periodB,
  invertChange,
}: Readonly<CategoryColumnsOptions>): DataTableColumn<CategoryDelta>[] {
  return [
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      sortType: 'text',
      sortValue: (delta) => delta.category,
      mobilePrimary: true,
      cell: (delta) => (
        <span className="block text-sm font-medium text-foreground">{delta.category}</span>
      ),
    },
    {
      key: 'bars',
      header: 'Before and after',
      widthClass: 'w-[42%]',
      mobileLabel: 'Period comparison',
      cell: (delta) => (
        <ComparisonDumbbell
          valueA={delta.periodA}
          valueB={delta.periodB}
          max={axisMax}
          tone={changeTone(delta.change, invertChange)}
          ariaLabel={`${delta.category}: ${formatCurrency(delta.periodA)} in ${periodA.label}, ${formatCurrency(delta.periodB)} in ${periodB.label}`}
        />
      ),
    },
    {
      key: 'periodB',
      // The legend above the table names both periods, so the long
      // "(to same day)" label is not repeated here or per row.
      header: 'Amount',
      align: 'right',
      sortable: true,
      widthClass: 'w-40',
      mobileLabel: 'Values',
      sortValue: (delta) => delta.periodB,
      cell: (delta) => (
        <div className="leading-relaxed tabular-nums">
          <p className="text-sm font-semibold text-foreground">{formatCurrency(delta.periodB)}</p>
          <p className="whitespace-nowrap text-xs text-muted-foreground">
            <span className="sr-only">{periodA.label}: </span>
            <span aria-hidden="true">vs </span>
            {formatCurrency(delta.periodA)}
          </p>
        </div>
      ),
    },
    {
      key: 'change',
      header: 'Change',
      align: 'right',
      sortable: true,
      widthClass: 'w-24',
      mobileLabel: 'Change',
      sortValue: (delta) => delta.change,
      cell: (delta) => {
        const isGood = invertChange ? delta.change < 0 : delta.change >= 0
        return (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold tabular-nums ${changeBadgeClass(delta.change, isGood)}`}
          >
            <ChangeIcon change={delta.change} size="w-3 h-3" />
            {percentChange(delta.periodB, delta.periodA) === null ? 'New' : formatPercent(delta.change, true)}
          </span>
        )
      },
    },
  ]
}

/**
 * Sortable category-comparison table. Each row shows period A vs B as a
 * dumbbell (A hollow, B solid, all rows on one scale) plus a signed %-change
 * badge. Sortable by category name, either period total, or the
 * change magnitude so the user can surface the biggest movers either way.
 */
export function CategorySection({
  title, deltas, periodA, periodB, invertChange, withRanks, delay,
}: Readonly<CategorySectionProps>) {
  const [view, setView] = useState<'table' | 'ranks'>('table')
  const showRanks = view === 'ranks' && deltas.length > 0
  const axisMax = deltas.length > 0 ? Math.max(deltas[0].periodA, deltas[0].periodB, 1) : 1
  const columns = buildCategoryColumns({ axisMax, periodA, periodB, invertChange })

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="ledger-panel min-w-0 p-panel"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="text-panel-title">{title}</h2>
          <span className="text-xs tabular-nums text-muted-foreground">{deltas.length} categories</span>
        </div>
        {withRanks && <ViewSwitch options={VIEWS} value={view} onChange={setView} />}
      </div>
      {showRanks ? (
        <CategorySlopeChart deltas={deltas} periodA={periodA} periodB={periodB} />
      ) : (
        <>
          <p className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-full border-2 border-foreground" />
              {periodA.label}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-foreground" />
              {periodB.label}
            </span>
            <span>{invertChange ? 'Red spent more, green spent less.' : 'Green earned more, red earned less.'} All rows share one scale.</span>
          </p>
          {deltas.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No {title.toLowerCase().replace(' categories', '')} data for selected periods.
            </p>
          ) : (
            <DataTable
              columns={columns}
              rows={deltas}
              rowKey={(d) => d.category}
              initialSort={{ key: 'periodB', dir: 'desc' }}
              ariaLabel={title}
              stickyHeader
              mobileCards
              maxHeightClass="max-h-[56rem]"
            />
          )}
        </>
      )}
    </motion.div>
  )
}

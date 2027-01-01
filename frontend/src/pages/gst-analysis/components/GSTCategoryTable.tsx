import { useMemo } from 'react'
import { motion } from 'motion/react'

import { ProgressBar } from '@/components/shared'
import { DataTable, Money, type DataTableColumn } from '@/components/ui'
import { fadeUpItem } from '@/constants/animations'
import { colors } from '@/constants/colors'
import { formatCurrencyCompact, formatPercent } from '@/lib/formatters'
import type { GSTCategoryBreakdown, GSTSummary } from '@/lib/gstCalculator'

// Class twin of the GST slab palette (`gstSlabColor`) for the DOM badge: an
// inline style from a resolved hex keeps the old theme after a toggle. Same hue per slab; the tint is the old `${hex}20` (~12%).
const GST_SLAB_BADGE_CLASS: Record<number, string> = {
  0: 'bg-app-green/12 text-app-green',
  3: 'bg-app-yellow/12 text-app-yellow',
  5: 'bg-app-teal/12 text-app-teal',
  12: 'bg-app-blue/12 text-app-blue',
  18: 'bg-app-indigo/12 text-app-indigo',
  28: 'bg-app-orange/12 text-app-orange',
  40: 'bg-app-red/12 text-app-red',
}

interface Props {
  data: GSTSummary
}

export default function GSTCategoryTable({ data }: Readonly<Props>) {
  const columns = useMemo(() => {
    const maxSpending = Math.max(0, ...data.categoryBreakdown.map((category) => category.spending))
    return buildColumns(maxSpending)
  }, [data.categoryBreakdown])

  return (
    <motion.div
      variants={fadeUpItem}
      className="ledger-panel p-panel"
    >
      <div className="mb-4">
        <h3 className="text-panel-title text-foreground">Estimated GST by category</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Spending, applied rate, and estimated tax contribution
        </p>
      </div>
      <DataTable<GSTCategoryBreakdown>
        columns={columns}
        rows={data.categoryBreakdown}
        rowKey={(category) => `${category.parentCategory}/${category.category}`}
        initialSort={{ key: 'gstAmount', dir: 'desc' }}
        ariaLabel="GST estimated per category"
        mobileCards
      />
      <div className="mt-2 rounded-xl bg-[var(--overlay-2)] px-4 py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm">
        <span className="font-semibold text-foreground">Total</span>
        <span className="flex items-center gap-4 tabular-nums">
          <Money value={data.totalSpending} formatter={formatCurrencyCompact} bold />
          <span className="font-semibold text-muted-foreground">
            {formatPercent(data.effectiveRate)}
          </span>
          <Money value={data.totalGST} formatter={formatCurrencyCompact} bold className="text-app-indigo" />
        </span>
      </div>
    </motion.div>
  )
}

function buildColumns(maxSpending: number): DataTableColumn<GSTCategoryBreakdown>[] {
  return [
    {
      key: 'category',
      header: 'Category',
      sortType: 'text',
      mobilePrimary: true,
      cell: (category) => (
        <>
          <span className="font-medium text-foreground">{category.category}</span>
          {category.parentCategory !== category.category && (
            <span className="text-xs text-muted-foreground ml-2">
              {category.parentCategory}
            </span>
          )}
        </>
      ),
    },
    {
      key: 'spending',
      header: 'Spending',
      align: 'right',
      sortable: true,
      sortValue: (category) => category.spending,
      cell: (category) => (
        <div className="flex items-center justify-end gap-2.5">
          <ProgressBar
            value={category.spending}
            max={maxSpending}
            color={colors.app.indigo}
            className="w-16 sm:w-20 shrink-0"
            ariaLabel={`${category.category} spending share`}
          />
          <Money value={category.spending} formatter={formatCurrencyCompact} width="sm" />
        </div>
      ),
    },
    {
      key: 'gstRate',
      header: 'GST Rate',
      align: 'right',
      cell: (category) => (
        <span
          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
            GST_SLAB_BADGE_CLASS[category.gstRate] ?? 'bg-app-blue/12 text-app-blue'
          }`}
        >
          {category.gstRate}%
        </span>
      ),
    },
    {
      key: 'gstAmount',
      header: 'Est. GST',
      align: 'right',
      sortable: true,
      cell: (category) => (
        <span className="text-app-indigo font-medium">
          {formatCurrencyCompact(category.gstAmount)}
        </span>
      ),
    },
    {
      key: 'transactionCount',
      header: 'Txns',
      align: 'right',
      sortable: true,
      cell: (category) => (
        <span className="text-muted-foreground">{category.transactionCount}</span>
      ),
    },
  ]
}

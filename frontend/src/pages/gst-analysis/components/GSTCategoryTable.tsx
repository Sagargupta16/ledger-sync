import { useMemo, useState } from 'react'
import { motion } from 'motion/react'

import { ProgressBar } from '@/components/shared'
import { Button, DataTable, Money, type DataTableColumn } from '@/components/ui'
import { fadeUpItem } from '@/constants/animations'
import { colors } from '@/constants/colors'
import { useIsMobile } from '@/hooks/useIsMobile'
import { formatCurrencyCompact, formatPercent, getActiveLocale } from '@/lib/formatters'
import type { GSTCategoryBreakdown, GSTSummary } from '@/lib/gstCalculator'

// Class twin of the GST slab palette (`gstSlabCssColor`) for the DOM badge: an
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

/** Rows a phone shows before "Show all". */
const PHONE_ROWS = 10

/** The table's column widths, shared with the total row from `md` up, so each total sits under its figures. */
const WIDTH = { spending: 'w-44', rate: 'w-24', gst: 'w-28', count: 'w-20' } as const
const TOTAL_GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_11rem_6rem_7rem_5rem]'

interface Props {
  data: GSTSummary
}

export default function GSTCategoryTable({ data }: Readonly<Props>) {
  const isMobile = useIsMobile()
  const [showAll, setShowAll] = useState(false)
  const categories = data.categoryBreakdown
  const columns = useMemo(
    () => (isMobile ? PHONE_COLUMNS : buildColumns(Math.max(0, ...categories.map((category) => category.spending)))),
    [categories, isMobile],
  )
  const canShorten = isMobile && categories.length > PHONE_ROWS
  // The breakdown comes sorted by estimated GST, largest first.
  const shortened = canShorten && !showAll
  const rows = shortened ? categories.slice(0, PHONE_ROWS) : categories
  const transactions = categories.reduce((sum, category) => sum + category.transactionCount, 0)

  return (
    <motion.div
      variants={fadeUpItem}
      className="ledger-panel p-panel"
    >
      <div className="mb-4">
        <h3 className="text-panel-title text-foreground">Estimated GST by category</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {shortened
            ? `The ${PHONE_ROWS} categories with the most estimated GST`
            : 'Spending, applied rate, and estimated tax contribution'}
        </p>
      </div>
      <DataTable<GSTCategoryBreakdown>
        columns={columns}
        rows={rows}
        rowKey={(category) => `${category.parentCategory}/${category.category}`}
        initialSort={{ key: 'gstAmount', dir: 'desc' }}
        ariaLabel="GST estimated per category"
      />
      {canShorten && (
        <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => setShowAll(!showAll)}>
          {showAll ? `Show the top ${PHONE_ROWS}` : `Show all ${categories.length}`}
        </Button>
      )}
      <div className={`mt-2 flex items-center gap-4 rounded-xl bg-[var(--overlay-2)] px-3 py-3 text-sm md:gap-0 md:px-0 md:text-right md:[&>*]:px-3 ${TOTAL_GRID}`}>
        <span className="mr-auto font-semibold text-foreground md:text-left">Total</span>
        <Money value={data.totalSpending} formatter={formatCurrencyCompact} bold />
        <span className="font-semibold tabular-nums text-muted-foreground">{formatPercent(data.effectiveRate)}</span>
        <Money value={data.totalGST} formatter={formatCurrencyCompact} bold className="text-app-indigo" />
        <span className="hidden tabular-nums text-muted-foreground md:inline">{transactions.toLocaleString(getActiveLocale())}</span>
      </div>
    </motion.div>
  )
}

function RateBadge({ rate }: Readonly<{ rate: number }>) {
  return (
    <span className={`inline-flex shrink-0 px-2 py-0.5 rounded-full text-xs font-medium ${GST_SLAB_BADGE_CLASS[rate] ?? 'bg-app-blue/12 text-app-blue'}`}>
      {rate}%
    </span>
  )
}

/** Two lines a row on a phone: the name over its rate, count and parent, beside the two amounts. */
const PHONE_COLUMNS: readonly DataTableColumn<GSTCategoryBreakdown>[] = [
  {
    key: 'category',
    header: 'Category',
    cellClassName: () => 'w-full max-w-0',
    cell: (category) => (
      <>
        <span className="block truncate font-medium text-foreground">{category.category}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
          <RateBadge rate={category.gstRate} />
          <span className="shrink-0 whitespace-nowrap">
            {category.transactionCount.toLocaleString(getActiveLocale())} {category.transactionCount === 1 ? 'txn' : 'txns'}
            {category.parentCategory !== category.category && ','}
          </span>
          {category.parentCategory !== category.category && (
            <span className="min-w-0 break-words">{category.parentCategory}</span>
          )}
        </span>
      </>
    ),
  },
  {
    key: 'spending',
    header: 'Spending',
    align: 'right',
    sortable: true,
    cell: (category) => <Money value={category.spending} formatter={formatCurrencyCompact} />,
  },
  {
    key: 'gstAmount',
    header: 'GST',
    align: 'right',
    sortable: true,
    cell: (category) => <Money value={category.gstAmount} formatter={formatCurrencyCompact} className="text-app-indigo" />,
  },
]

function buildColumns(maxSpending: number): DataTableColumn<GSTCategoryBreakdown>[] {
  return [
    {
      key: 'category',
      header: 'Category',
      sortType: 'text',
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
      widthClass: WIDTH.spending,
      sortable: true,
      sortValue: (category) => category.spending,
      cell: (category) => (
        <div className="flex items-center justify-end gap-2.5">
          <ProgressBar
            value={category.spending}
            max={maxSpending}
            color={colors.app.indigo}
            className="w-16 shrink-0"
            ariaLabel={`${category.category} spending share`}
          />
          <Money value={category.spending} formatter={formatCurrencyCompact} className="w-18" />
        </div>
      ),
    },
    {
      key: 'gstRate',
      header: 'GST Rate',
      align: 'right',
      widthClass: WIDTH.rate,
      cell: (category) => <RateBadge rate={category.gstRate} />,
    },
    {
      key: 'gstAmount',
      header: 'Est. GST',
      align: 'right',
      widthClass: WIDTH.gst,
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
      widthClass: WIDTH.count,
      sortable: true,
      cell: (category) => (
        <span className="text-muted-foreground">{category.transactionCount.toLocaleString(getActiveLocale())}</span>
      ),
    },
  ]
}

import {
  metaHelper,
  rowSortingFeature,
  tableFeatures,
  type Column,
  type ColumnDef,
} from '@tanstack/react-table'
import { ArrowDown, ArrowRightLeft, ArrowUp, ArrowUpDown, TrendingUp, TrendingDown } from 'lucide-react'

import type { Transaction } from '@/types'
import { formatCurrency, formatDate } from '@/lib/formatters'
import { Button } from '@/components/ui'

import TagChips from './TagChips'
import TagEditor from './TagEditor'

/** Table meta threaded from TransactionTable (facet tag names for TagEditor). */
export interface TransactionTableMeta {
  availableTags: string[]
}

/**
 * Features the transaction table registers. Rows arrive already sorted by the
 * server (`manualSorting`), so only the sorting state and header toggles are
 * needed -- no client-side sorted row model or sort functions.
 */
export const transactionTableFeatures = tableFeatures({
  rowSortingFeature,
  tableMeta: metaHelper<TransactionTableMeta>(),
})

export type TransactionTableFeatures = typeof transactionTableFeatures

/** Direction-aware sort icon for a sortable column header. */
function sortIcon(column: Column<TransactionTableFeatures, Transaction, unknown>) {
  const sorted = column.getIsSorted()
  if (sorted === 'asc') return <ArrowUp className="w-4 h-4" aria-hidden="true" />
  if (sorted === 'desc') return <ArrowDown className="w-4 h-4" aria-hidden="true" />
  return <ArrowUpDown className="w-4 h-4 opacity-60" aria-hidden="true" />
}

export const transactionColumns: ColumnDef<TransactionTableFeatures, Transaction>[] = [
  {
    accessorKey: 'date',
    // The page opens sorted by date descending; without this the first click removes that sort and nothing visibly changes.
    sortDescFirst: true,
    header: ({ column }) => (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => column.toggleSorting()}
        className="px-0 text-text-tertiary hover:text-foreground"
      >
        Date
        {sortIcon(column)}
      </Button>
    ),
    cell: ({ row }) => (
      <span className="text-sm text-text-tertiary">{formatDate(row.original.date, { month: 'short', day: '2-digit', year: 'numeric' })}</span>
    ),
  },
  {
    accessorKey: 'type',
    header: 'Type',
    enableSorting: false,
    cell: ({ row }) => {
      const type = row.original.type
      const typeIcon = (() => {
        if (type === 'Income') return <TrendingUp className="w-4 h-4 text-app-green" />
        if (type === 'Transfer') return <ArrowRightLeft className="w-4 h-4 text-app-teal" />
        return <TrendingDown className="w-4 h-4 text-app-red" />
      })()
      return (
        <div className="flex items-center gap-2">
          {typeIcon}
          <span className="text-sm">{type}</span>
        </div>
      )
    },
  },
  {
    accessorKey: 'category',
    header: 'Category',
    enableSorting: false,
    cell: ({ row }) => (
      <div className="space-y-0.5">
        <div className="text-sm font-medium text-muted-foreground">{row.original.category}</div>
        {row.original.subcategory && (
          <div className="text-xs text-text-tertiary">{row.original.subcategory}</div>
        )}
        {row.original.tags && row.original.tags.length > 0 && (
          <TagChips tags={row.original.tags} />
        )}
      </div>
    ),
  },
  {
    accessorKey: 'account',
    header: 'Account',
    enableSorting: false,
    cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.account}</span>,
  },
  {
    accessorKey: 'amount',
    header: ({ column }) => (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => column.toggleSorting()}
        className="px-0 text-text-tertiary hover:text-foreground"
      >
        Amount
        {sortIcon(column)}
      </Button>
    ),
    cell: ({ row }) => {
      const amount = row.original.amount
      const type = row.original.type
      const isIncome = type === 'Income'
      const isTransfer = type === 'Transfer'

      const colorClass = (() => {
        if (isTransfer) return 'text-app-teal'
        if (isIncome) return 'text-app-green'
        return 'text-app-red'
      })()

      const prefix = (() => {
        if (isTransfer) return ''
        if (isIncome) return '+'
        return '-'
      })()

      return (
        <span className={`text-sm font-semibold ${colorClass}`}>
          {prefix}
          {formatCurrency(Math.abs(amount))}
        </span>
      )
    },
  },
  {
    accessorKey: 'note',
    header: 'Note',
    enableSorting: false,
    cell: ({ row }) => (
      <span
        className="text-sm text-text-tertiary truncate max-w-[120px] lg:max-w-[200px] block"
        title={row.original.note || undefined}
      >
        {row.original.note || '-'}
      </span>
    ),
  },
  {
    id: 'actions',
    header: '',
    enableSorting: false,
    cell: ({ row, table }) => (
      <TagEditor
        transactionId={row.original.id}
        tags={row.original.tags ?? []}
        availableTags={table.options.meta?.availableTags ?? []}
      />
    ),
  },
]

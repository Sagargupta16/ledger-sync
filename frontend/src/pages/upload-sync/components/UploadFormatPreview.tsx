import { useState } from 'react'

import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'

import { Button, DataTable, Money, type DataTableColumn } from '@/components/ui'
import { getSemanticBadgeClass } from '@/constants/chartColors'
import { useIsMobile } from '@/hooks/useIsMobile'
import { cn } from '@/lib/cn'
import { formatInr } from '@/lib/rsuTaxFx'

interface SampleTransaction {
  readonly date: string
  readonly account: string
  readonly category: string
  readonly subcategory: string
  readonly type: string
  readonly amount: number
  readonly note: string
}

const SAMPLE_EXCEL_DATA: readonly SampleTransaction[] = [
  { date: '2024-01-15', account: 'HDFC Bank', category: 'Salary', subcategory: 'Monthly', type: 'Income', amount: 85000, note: 'Jan Salary' },
  { date: '2024-01-16', account: 'HDFC Bank', category: 'Food', subcategory: 'Groceries', type: 'Expense', amount: 3500, note: 'Big Basket' },
  { date: '2024-01-18', account: 'ICICI Card', category: 'Shopping', subcategory: 'Electronics', type: 'Expense', amount: 15999, note: 'Headphones' },
  { date: '2024-01-20', account: 'HDFC Bank', category: 'Investment', subcategory: 'Mutual Fund', type: 'Transfer-Out', amount: 10000, note: 'SIP' },
]

const TYPE_STYLES: Record<string, string> = {
  Income: getSemanticBadgeClass('Income'),
  Expense: getSemanticBadgeClass('Expense'),
  'Transfer-Out': getSemanticBadgeClass('Transfer-Out'),
  'Transfer-In': getSemanticBadgeClass('Transfer-In'),
}

const COLUMNS: readonly DataTableColumn<SampleTransaction>[] = [
  {
    key: 'date',
    header: 'Date',
    cell: (row) => <span className="tabular-nums text-xs">{row.date}</span>,
  },
  {
    key: 'account',
    header: 'Account',
    mobilePrimary: true,
    cell: (row) => <span className="font-medium text-foreground">{row.account}</span>,
  },
  {
    key: 'category',
    header: 'Category',
    cell: (row) => row.category,
  },
  {
    key: 'subcategory',
    header: 'Subcategory',
    cell: (row) => <span className="text-text-tertiary">{row.subcategory}</span>,
  },
  {
    key: 'type',
    header: 'Type',
    cell: (row) => (
      <span
        className={cn(
          'rounded-full border px-2 py-0.5 text-xs font-medium',
          TYPE_STYLES[row.type] || 'bg-muted-foreground/20 text-muted-foreground',
        )}
      >
        {row.type}
      </span>
    ),
  },
  {
    key: 'amount',
    header: 'Amount',
    align: 'right',
    cell: (row) => <Money value={row.amount} formatter={formatInr} />,
  },
  {
    key: 'note',
    header: 'Note',
    cell: (row) => <span className="text-xs text-text-tertiary">{row.note}</span>,
  },
]

export default function UploadFormatPreview() {
  // Stacked sample cards run long on a phone, so one shows until asked.
  const isMobile = useIsMobile()
  const [showAll, setShowAll] = useState(false)
  const rows = isMobile && !showAll ? SAMPLE_EXCEL_DATA.slice(0, 1) : SAMPLE_EXCEL_DATA

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="ledger-panel p-panel"
      aria-labelledby="expected-format-title"
    >
      <div className="mb-4">
        <h2 id="expected-format-title" className="text-panel-title text-foreground">
          Expected format
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Include all history and accounts, using these fields and INR source amounts
        </p>
      </div>

      <div>
        <DataTable
          columns={COLUMNS}
          rows={rows}
          rowKey={(row) => `${row.date}-${row.amount}-${row.note}`}
          ariaLabel="Example transaction import spreadsheet with supported columns"
          animateRows={false}
          mobileCards
        />
        {isMobile && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowAll(!showAll)}
            aria-expanded={showAll}
            className="mt-2 w-full"
          >
            {showAll ? 'Show one' : `See all ${SAMPLE_EXCEL_DATA.length} samples`}
          </Button>
        )}
        <div className="flex items-start mt-2 gap-2 rounded-xl bg-[var(--overlay-2)] px-4 py-3">
          <ArrowRight className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-pretty text-xs text-muted-foreground">
            Column names are flexible: <span className="text-foreground">"Period"</span> or{' '}
            <span className="text-foreground">"Date"</span> both work. Export from Money Manager
            Pro for best results, or upload its .mmbak backup directly.
            {' '}Dates must be real calendar days. Use plain numbers for amounts;
            signed values are imported as magnitudes and the transaction type supplies direction.
            {' '}Non-INR source amounts are rejected. Display conversion remains available in Settings.
          </p>
        </div>
      </div>
    </motion.section>
  )
}

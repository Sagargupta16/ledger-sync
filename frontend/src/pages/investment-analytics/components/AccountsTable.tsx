import { ProgressBar } from '@/components/shared'
import { DataTable, type DataTableColumn } from '@/components/ui'
import { colors } from '@/constants/colors'
import { formatCurrency, formatPercent } from '@/lib/formatters'

interface PortfolioRow {
  name: string
  value: number
  percentage: string
}

interface AccountsTableProps {
  portfolioData: Array<PortfolioRow>
  /** Total accounts before the top-8 cap, so we can surface a "+N more" note. */
  totalAccountCount: number
}

const COLUMNS: DataTableColumn<PortfolioRow>[] = [
  {
    key: 'name',
    header: 'Account',
    sortable: true,
    sortType: 'text',
    mobilePrimary: true,
    cell: (row) => <span className="text-foreground font-medium">{row.name}</span>,
  },
  {
    key: 'value',
    header: 'Value',
    align: 'right',
    sortable: true,
    sortValue: (row) => row.value,
    mobileLabel: 'Value',
    cell: (row) => (
      <span className="ledger-figure text-app-green">{formatCurrency(row.value)}</span>
    ),
  },
  {
    key: 'percentage',
    header: 'Allocation',
    align: 'right',
    sortable: true,
    sortValue: (row) => Number.parseFloat(row.percentage),
    mobileLabel: 'Allocation',
    cell: (row) => {
      const pct = Number.parseFloat(row.percentage)
      return (
        <div className="flex items-center justify-end gap-2.5">
          <ProgressBar
            value={pct}
            color={colors.app.purple}
            className="w-24 shrink-0 sm:w-40"
            ariaLabel={`${row.name} allocation share`}
          />
          <span className="ledger-figure w-12 text-right text-app-purple">{formatPercent(pct)}</span>
        </div>
      )
    },
  },
]

export function AccountsTable({
  portfolioData,
  totalAccountCount,
}: Readonly<AccountsTableProps>) {
  const cappedCount = portfolioData.length

  return (
    <section
      className="ledger-panel p-panel [&_thead_button]:min-h-11"
      aria-labelledby="investment-accounts-title"
    >
      <h2 id="investment-accounts-title" className="mb-4 text-panel-title text-foreground">
        Investment Accounts
      </h2>
      <DataTable<PortfolioRow>
        columns={COLUMNS}
        rows={portfolioData}
        rowKey={(row) => row.name}
        initialSort={{ key: 'value', dir: 'desc' }}
        ariaLabel="Investment accounts by value and allocation"
        mobileCards
      />
      {totalAccountCount > cappedCount && (
        <p className="mt-3 text-xs text-text-tertiary">
          Showing the top {cappedCount} accounts by value. +{totalAccountCount - cappedCount} more
          not shown.
        </p>
      )}
    </section>
  )
}

import { useState, useMemo } from 'react'

import { ArrowLeftRight, Download, Receipt, TrendingDown, TrendingUp } from 'lucide-react'
import type { SortingState } from '@tanstack/react-table'
import { useLocation } from 'react-router'
import { toast } from 'sonner'

import { Button, PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import TransactionTable from '@/components/transactions/TransactionTable'
import TransactionFilters, { type FilterValues } from '@/components/transactions/TransactionFilters'
import SavedViewsMenu from '@/components/transactions/SavedViewsMenu'
import SmartSearchIndexCard from '@/components/transactions/SmartSearchIndexCard'
import SmartSearchPausedNotice from '@/components/transactions/SmartSearchPausedNotice'
import SmartSearchResults from '@/components/transactions/SmartSearchResults'
import Pagination from '@/components/transactions/Pagination'
import PageErrorState from '@/components/shared/PageErrorState'
import ProgressBar from '@/components/shared/ProgressBar'
import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { ROUTES } from '@/constants'
import { colors } from '@/constants/colors'
import { useSmartSearchMode } from '@/hooks/api/useSemanticSearch'
import { useTransactionFacets } from '@/hooks/api/useTransactions'
import { useTransactionPage } from '@/hooks/api/useTransactionPage'
import { getTodayKey } from '@/lib/dateUtils'
import { getActiveLocale } from '@/lib/formatters'
import { pageStatus } from '@/lib/queryStatus'
import { transactionsService, type TransactionFilters as ServiceFilters } from '@/services/api/transactions'
import { isMotionReduced } from '@/store/motionStore'

const URL_FILTER_KEYS = ['query', 'category', 'account', 'type', 'tag', 'start_date', 'end_date'] as const

const TYPE_TILES = [
  { key: 'income', label: 'Income', color: colors.app.green, icon: TrendingUp },
  { key: 'expense', label: 'Expense', color: colors.app.red, icon: TrendingDown },
  { key: 'transfer', label: 'Transfer', color: colors.app.teal, icon: ArrowLeftRight },
] as const

/** Same filters, ignoring key order and unset values. */
function sameFilters(a: FilterValues, b: FilterValues): boolean {
  const keys = Object.keys({ ...a, ...b }) as (keyof FilterValues)[]
  return keys.every((key) => (a[key] ?? '') === (b[key] ?? ''))
}

/** Seed the filters from the query string, e.g. /transactions?type=Income&category=Salary. */
function filtersFromUrl(): FilterValues {
  const params = new URLSearchParams(globalThis.location.search)
  const filters: FilterValues = {}
  for (const key of URL_FILTER_KEYS) {
    const value = params.get(key)
    if (value) filters[key] = value
  }
  return filters
}

/** Map component filter + sorting state to API query params */
function buildServerFilters(
  filters: FilterValues,
  sorting: SortingState,
  currentPage: number,
  itemsPerPage: number,
): ServiceFilters & { limit: number; offset: number } {
  const sortField = sorting[0]?.id ?? 'date'
  const sortOrder: 'asc' | 'desc' = (sorting[0]?.desc ?? true) ? 'desc' : 'asc'

  return {
    query: filters.query?.trim() || undefined,
    category: filters.category || undefined,
    account: filters.account || undefined,
    type: filters.type || undefined,
    tag: filters.tag || undefined,
    min_amount: filters.min_amount,
    max_amount: filters.max_amount,
    start_date: filters.start_date || undefined,
    end_date: filters.end_date || undefined,
    sort: sortField,
    sort_order: sortOrder,
    limit: itemsPerPage,
    offset: (currentPage - 1) * itemsPerPage,
  }
}

/** Each navigation here (a search palette result, a link) starts the page over with that URL's filters. */
export default function TransactionsPage() {
  const { key, pathname, hash } = useLocation()
  const [visit, setVisit] = useState(key)
  // The skip link (#main-content) and leaving the page also change the location; neither is a new visit.
  if (key !== visit && pathname === ROUTES.TRANSACTIONS && !hash) setVisit(key)
  return <TransactionsView key={visit} />
}

function TransactionsView() {
  const [filters, setFilters] = useState<FilterValues>(filtersFromUrl)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'date', desc: true }])
  const [isExporting, setIsExporting] = useState(false)
  // Bumped on each saved-view apply to remount TransactionFilters, which
  // re-seeds its internal state from initialValues.
  const [filtersVersion, setFiltersVersion] = useState(0)
  // Named while the filters still match the saved view they came from.
  const [appliedView, setAppliedView] = useState<{ name: string; filters: FilterValues } | null>(null)
  // Smart search ranks the search box by meaning once its index can answer.
  const [smartSearchOn, setSmartSearchOn] = useState(false)
  const smart = useSmartSearchMode(smartSearchOn, filters)
  const smartActive = smart.active !== null

  // Build server-side filter params from current UI state
  const serverFilters = useMemo(
    () => buildServerFilters(
      smartActive ? { ...filters, query: undefined } : filters, sorting, currentPage, itemsPerPage,
    ),
    [filters, smartActive, sorting, currentPage, itemsPerPage],
  )

  // Dropdown options + per-type counts, aggregated server-side (no full-ledger
  // fetch). categories/accounts feed the filter dropdowns; the counts feed the
  // summary card.
  const facetsQuery = useTransactionFacets()
  const facets = facetsQuery.data
  const categories = facets?.categories ?? []
  // Transfer routing labels arrive separately so they can sit in their own
  // dropdown group instead of burying the real categories.
  const transferCategories = facets?.transfer_categories ?? []
  const accounts = facets?.accounts ?? []
  const typeCounts = {
    income: facets?.income_count ?? 0,
    expense: facets?.expense_count ?? 0,
    transfer: facets?.transfer_count ?? 0,
  }
  const typeMixTotal = typeCounts.income + typeCounts.expense + typeCounts.transfer

  // Fetch filtered + sorted + paginated rows from the server. The response
  // carries the filtered total, so no separate count query is needed.
  const pageQuery = useTransactionPage(serverFilters)
  const page = pageQuery.data
  const filteredTransactions = page?.data ?? []
  const total = page?.total ?? facets?.total_count ?? 0
  const unfilteredTotal = facets?.total_count ?? 0
  // A refetch can shrink the filtered total under the current page; step back
  // to the last page instead of showing an empty one.
  const lastPage = Math.max(1, Math.ceil(total / itemsPerPage))
  if (page && currentPage > lastPage) setCurrentPage(lastPage)
  // When filters narrow the result set, show "X of Y" so the card doesn't
  // contradict the filtered count shown in pagination.
  const isFiltered = total !== unfilteredTotal
  const availableTags = facets?.tags?.map((t) => t.name) ?? []
  let exportTitle: string | undefined
  if (smartActive) exportTitle = 'Export covers the regular search. Turn off Smart search to export.'
  else if (filteredTransactions.length === 0) exportTitle = 'No transactions to export'

  const handleFilterChange = (newFilters: FilterValues) => {
    setFilters(newFilters)
    setCurrentPage(1) // Reset to first page when filters change
  }

  const handleApplyView = (viewFilters: FilterValues, name: string) => {
    setAppliedView({ name, filters: viewFilters })
    setFilters(viewFilters)
    setCurrentPage(1)
    setFiltersVersion((v) => v + 1)
    // The remount drops the clicked row, so hand the keyboard back to the Views button.
    requestAnimationFrame(() => document.getElementById('saved-views-button')?.focus({ preventScroll: true }))
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    document.getElementById('main-content')?.scrollTo({
      top: 0,
      behavior: isMotionReduced() ? 'auto' : 'smooth',
    })
  }

  const handleItemsPerPageChange = (items: number) => {
    setItemsPerPage(items)
    setCurrentPage(1)
  }

  const handleExportCSV = async () => {
    setIsExporting(true)
    try {
      const blob = await transactionsService.exportToCSV({
        ...filters,
        query: filters.query?.trim() || undefined,
        sort: serverFilters.sort,
        sort_order: serverFilters.sort_order,
      })
      const url = globalThis.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      // The filename should carry the day the user is looking at, not the UTC
      // day: exporting at 02:00 IST previously stamped yesterday's date.
      a.download = `transactions-${getTodayKey()}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      // Defer URL revocation so the browser has time to start the download
      setTimeout(() => globalThis.URL.revokeObjectURL(url), 1000)
      toast.success('Export successful!', {
        description: 'Your transactions have been exported to CSV',
      })
    } catch {
      toast.error('Export failed', {
        description: 'Failed to export transactions. Please try again.',
      })
    } finally {
      setIsExporting(false)
    }
  }

  // Pinned once scrolled to, so search, saved views and the advanced filters
  // stay reachable over the whole table, and over a page-level error.
  const filterBar = (
    <StickyToolbar label="Transaction filters">
      <TransactionFilters
        key={filtersVersion}
        onFilterChange={handleFilterChange}
        categories={categories}
        transferCategories={transferCategories}
        accounts={accounts}
        initialValues={filters}
        tagOptions={facets?.tags ?? []}
        savedViewsSlot={<SavedViewsMenu currentFilters={filters} onApply={handleApplyView} />}
        smartSearch={smartSearchOn}
        onSmartSearchChange={setSmartSearchOn}
        viewName={appliedView && sameFilters(appliedView.filters, filters) ? appliedView.name : undefined}
        resultCount={smartActive ? undefined : total}
      />
    </StickyToolbar>
  )

  // A read that fails on a refetch keeps its rows; only one with nothing blocks.
  const status = pageStatus([facetsQuery, pageQuery])

  if (status.kind === 'loading') return <PageSkeleton />

  if (status.kind === 'error') {
    return (
      <PageErrorState
        title="Transactions"
        subtitle="Search, filter, and export every reconciled ledger entry."
        onRetry={status.retry}
      >
        {filterBar}
      </PageErrorState>
    )
  }

  return (
    <PageContainer>
        {/* Header */}
        <PageHeader
          title="Transactions"
          subtitle="Search, filter, and export every reconciled ledger entry."
          action={
            <>
              <Button
                // handleExportCSV wraps its body in try/catch with an
                // "Export failed" toast, so it never rejects; `void` adapts the
                // async handler to the void-returning onClick prop.
                onClick={() => void handleExportCSV()}
                disabled={isExporting || filteredTransactions.length === 0 || smartActive}
                aria-disabled={isExporting || filteredTransactions.length === 0 || smartActive}
                aria-describedby={exportTitle ? 'export-note' : undefined}
                variant="outline"
                size="md"
                icon={<Download className={`size-4 ${isExporting ? 'animate-pulse' : ''}`} />}
              >
                {isExporting ? 'Exporting...' : 'Export CSV'}
              </Button>
              {exportTitle && (
                <span id="export-note" className="text-xs text-muted-foreground">{exportTitle}</span>
              )}
            </>
          }
        />

        <StatTiles label="Transactions by type">
          <StatTile
            tone="ink"
            label={isFiltered ? 'Matching transactions' : 'Total transactions'}
            value={total.toLocaleString(getActiveLocale())}
            note={isFiltered ? `of ${unfilteredTotal.toLocaleString(getActiveLocale())}` : undefined}
            icon={<Receipt />}
          />
          {TYPE_TILES.map(({ key, label, color, icon: Icon }, index) => (
            <StatTile
              key={key}
              index={index + 1}
              label={label}
              value={typeCounts[key].toLocaleString(getActiveLocale())}
              // The server counts types over the whole ledger, whatever is filtered.
              note={isFiltered ? 'Whole ledger' : undefined}
              icon={<Icon />}
              color={color}
            >
              <ProgressBar
                value={typeMixTotal > 0 ? (typeCounts[key] / typeMixTotal) * 100 : 0}
                color={color}
                ariaLabel={`${label} share of all transactions`}
              />
            </StatTile>
          ))}
        </StatTiles>

        {/* Filters */}
        {filterBar}

        {status.refreshFailed && <RefreshFailedNotice onRetry={status.retry} />}

        {smartSearchOn && <SmartSearchIndexCard statusQuery={smart.statusQuery} />}
        {smart.pausedFor && (
          <SmartSearchPausedNotice message={smart.pausedFor} onRetry={smart.resume} />
        )}

        {/* Table: ranked by meaning while Smart search answers the search box */}
        {smart.active ? (
          <SmartSearchResults {...smart.active} availableTags={availableTags} />
        ) : (
          <div>
            <TransactionTable
              transactions={filteredTransactions}
              isLoading={pageQuery.isLoading}
              sorting={sorting}
              onSortingChange={setSorting}
              availableTags={availableTags}
              footer={total > 0 && (
                <Pagination
                  currentPage={currentPage}
                  totalItems={total}
                  itemsPerPage={itemsPerPage}
                  onPageChange={handlePageChange}
                  onItemsPerPageChange={handleItemsPerPageChange}
                />
              )}
            />
          </div>
        )}
        <div className="ledger-ruler" aria-hidden="true" />
    </PageContainer>
  )
}

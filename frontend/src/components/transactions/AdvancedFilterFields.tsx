import { Input, Select } from '@/components/ui'
import { BASE_CURRENCY, getCurrencyMeta } from '@/constants/currencies'
import type { TagFacet } from '@/services/api/transactions'

import type { FilterValues } from './TransactionFilters'

const TRANSACTION_TYPES = ['Income', 'Expense', 'Transfer']

// The API compares amounts against the stored base-currency value, not the
// converted display currency, so the amount fields are labelled in base currency.
const BASE_CURRENCY_SYMBOL = getCurrencyMeta(BASE_CURRENCY).symbol

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

interface AdvancedFilterFieldsProps {
  filters: FilterValues
  onChange: (key: keyof FilterValues, value: string | number | undefined) => void
  categories: string[]
  transferCategories: string[]
  accounts: string[]
  tagOptions: TagFacet[]
}

/** The fields behind the Filters button: a panel on wide screens, a bottom sheet on phones. */
export default function AdvancedFilterFields({
  filters,
  onChange: handleFilterChange,
  categories,
  transferCategories,
  accounts,
  tagOptions,
}: Readonly<AdvancedFilterFieldsProps>) {
  // A fifth year digit makes a date the API rejects with a 422; ignoring it
  // leaves the field on its last valid date.
  const handleDateChange = (key: 'start_date' | 'end_date', value: string) => {
    if (value === '' || ISO_DATE.test(value)) handleFilterChange(key, value)
  }
  const { min_amount: min, max_amount: max } = filters
  const badRange = min !== undefined && max !== undefined && min > max
  const { start_date: start, end_date: end } = filters
  const badDates = Boolean(start && end && start > end)

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-tile">
        {/* Type Filter */}
        <div className="space-y-2">
          <label htmlFor="filter-type" className="block text-sm font-medium text-muted-foreground">Type</label>
          <Select
            id="filter-type"
            value={filters.type || ''}
            onChange={(e) => handleFilterChange('type', e.target.value)}
            options={[
              { value: '', label: 'All Types' },
              ...TRANSACTION_TYPES.map((type) => ({ value: type, label: type })),
            ]}
            aria-label="Filter by transaction type"
          />
        </div>

        {/* Category Filter */}
        <div className="space-y-2">
          <label htmlFor="filter-category" className="block text-sm font-medium text-muted-foreground">Category</label>
          <Select
            id="filter-category"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map((category) => ({ value: category, label: category })),
            ]}
            groups={[
              {
                label: 'Transfer routes',
                options: transferCategories.map((category) => ({
                  value: category,
                  label: category,
                })),
              },
            ]}
          />
        </div>

        {/* Account Filter */}
        <div className="space-y-2">
          <label htmlFor="filter-account" className="block text-sm font-medium text-muted-foreground">Account</label>
          <Select
            id="filter-account"
            value={filters.account || ''}
            onChange={(e) => handleFilterChange('account', e.target.value)}
            options={[
              { value: '', label: 'All Accounts' },
              ...accounts.map((account) => ({ value: account, label: account })),
            ]}
          />
        </div>

        {/* Tag Filter */}
        <div className="space-y-2">
          <label htmlFor="filter-tag" className="block text-sm font-medium text-muted-foreground">Tag</label>
          <Select
            id="filter-tag"
            value={filters.tag || ''}
            onChange={(e) => handleFilterChange('tag', e.target.value)}
            options={[
              { value: '', label: 'All tags' },
              ...tagOptions.map((tag) => ({
                value: tag.name,
                label: `${tag.name} (${tag.count})`,
              })),
            ]}
            aria-label="Filter by tag"
          />
        </div>

        {/* Start Date */}
        <div className="space-y-2">
          <label htmlFor="filter-start-date" className="block text-sm font-medium text-muted-foreground">
            Start Date
          </label>
          <Input
            id="filter-start-date"
            type="date"
            value={filters.start_date || ''}
            onChange={(e) => handleDateChange('start_date', e.target.value)}
          />
        </div>

        {/* End Date */}
        <div className="space-y-2">
          <label htmlFor="filter-end-date" className="block text-sm font-medium text-muted-foreground">
            End Date
          </label>
          <Input
            id="filter-end-date"
            type="date"
            value={filters.end_date || ''}
            onChange={(e) => handleDateChange('end_date', e.target.value)}
          />
          {badDates && (
            <p role="alert" className="text-sm text-app-red">
              Start date is after end date, so nothing can match.
            </p>
          )}
        </div>

        {/* Min Amount */}
        <div className="space-y-2">
          <label htmlFor="filter-min-amount" className="block text-sm font-medium text-muted-foreground">Min Amount ({BASE_CURRENCY_SYMBOL})</label>
          <Input
            id="filter-min-amount"
            type="number"
            inputMode="decimal"
            placeholder="0"
            value={filters.min_amount ?? ''}
            onChange={(e) => handleFilterChange('min_amount', e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>

        {/* Max Amount */}
        <div className="space-y-2">
          <label htmlFor="filter-max-amount" className="block text-sm font-medium text-muted-foreground">Max Amount ({BASE_CURRENCY_SYMBOL})</label>
          <Input
            id="filter-max-amount"
            type="number"
            inputMode="decimal"
            placeholder="∞"
            value={filters.max_amount ?? ''}
            onChange={(e) => handleFilterChange('max_amount', e.target.value ? Number(e.target.value) : undefined)}
          />
        </div>
      </div>
      {badRange && (
        <p role="alert" className="text-sm text-app-red">
          Min amount is above max amount, so nothing can match.
        </p>
      )}
    </div>
  )
}

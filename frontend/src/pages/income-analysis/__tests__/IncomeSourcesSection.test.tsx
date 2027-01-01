/**
 * The one card that lists income by source: its bar, rows, icons, drill-down
 * and empty state. Takes over the tests of the donut card it absorbed.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { trailingMonthKeys } from '@/components/analytics/categoryBreakdownUtils'
import { categoryBreakdownOptions } from '@/hooks/api/useAnalytics'

import IncomeSourcesSection from '../components/IncomeSourcesSection'

const DATA = { 'Employment Income': 450000, 'Refunds & Cashbacks': 53795, 'Investment Income': 25592 }

function renderSection(totals: Record<string, number>, onSelectCategory: (name: string) => void = () => {}) {
  const total = Object.values(totals).reduce((sum, value) => sum + value, 0)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  client.setQueryData(
    categoryBreakdownOptions({ transaction_type: 'income', start_date: undefined, end_date: undefined }).queryKey,
    {
      categories: Object.fromEntries(Object.entries(totals).map(([name, value]) => [
        name,
        { total: value, count: 1, percentage: (value / total) * 100, subcategories: { [`${name} detail`]: value } },
      ])),
      total,
    },
  )
  client.setQueryData(['category-monthly-history', 'income', trailingMonthKeys(12)], {})
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <IncomeSourcesSection dateRange={{}} categoryFilter={null} onSelectCategory={onSelectCategory} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('IncomeSourcesSection', () => {
  it('names the split bar once, with every share in it', () => {
    renderSection(DATA)

    expect(screen.getAllByRole('img', { name: /^Income Sources by share/ })).toHaveLength(1)
    expect(screen.getByRole('img', {
      name: 'Income Sources by share: Employment Income 85.0%, Refunds & Cashbacks 10.2%, Investment Income 4.8%',
    })).toBeInTheDocument()
  })

  it('keeps every amount and share as text OUTSIDE the named image', () => {
    // ARIA makes the children of role="img" presentational, so a row inside it
    // would never be read.
    renderSection(DATA)

    const bar = screen.getByRole('img', { name: /^Income Sources by share/ })
    const amount = screen.getByText('₹53,795.00')
    expect(bar.contains(amount)).toBe(false)
    expect(screen.getByText('10.2%')).toBeInTheDocument()
    expect(screen.getByText(/₹5,29,387\.00 total/)).toBeInTheDocument()
  })

  it("opens a source's transactions from its arrow and its subcategories from the row", () => {
    const onSelect = vi.fn()
    renderSection(DATA, onSelect)

    fireEvent.click(screen.getByRole('button', { name: 'Open Investment Income transactions' }))
    expect(onSelect).toHaveBeenCalledWith('Investment Income')
    fireEvent.click(screen.getByRole('button', { name: /^Investment Income/ }))
    expect(screen.getByText('Investment Income detail')).toBeInTheDocument()
  })

  it('maps both cashback spellings to the wallet icon, not the fallback', () => {
    // Cosmetic, but it is the same key-drift class: with only the singular
    // "Refund & Cashbacks" key mapped, every real (plural) row fell through to
    // the generic DollarSign.
    renderSection({ 'Refunds & Cashbacks': 100, 'Refund & Cashbacks': 100, 'Mystery Category': 100 })

    const iconClass = (name: RegExp) =>
      screen.getByRole('button', { name }).querySelector('svg')?.getAttribute('class') ?? ''
    expect(iconClass(/^Refunds & Cashbacks/)).toContain('lucide-wallet')
    expect(iconClass(/^Refund & Cashbacks/)).toContain('lucide-wallet')
    // The fallback still applies to a category nobody mapped.
    expect(iconClass(/^Mystery Category/)).toContain('lucide-dollar-sign')
  })
})

/**
 * The empty state used to read "Configure income categories in Settings to see
 * breakdown." with a "Go to Settings" button. This breakdown is the backend's
 * `category_breakdown`, bucketed from `transaction.category` alone
 * (`calculations_helpers.py::_compute_income_analysis`); the Settings
 * income-classification lists feed the cashback total and nothing here. So the
 * one action offered could not fix the empty chart, while the two things that
 * DO empty it -- no income rows, or a date range containing none -- went
 * unmentioned. The sibling `IncomeTrendSection` empties for exactly the same
 * reasons and already pointed at /upload.
 */
describe('IncomeSourcesSection empty state', () => {
  const renderEmpty = () => renderSection({})

  it('offers the action that can actually populate the chart', () => {
    renderEmpty()

    const action = screen.getByRole('link', { name: 'Upload Data' })
    expect(action).toHaveAttribute('href', '/upload')
    expect(screen.queryByRole('link', { name: 'Go to Settings' })).not.toBeInTheDocument()
  })

  it('never sends the user to Settings, which cannot change this breakdown', () => {
    // Broader than the label: any /settings destination here is the same defect.
    const { container } = renderEmpty()

    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs).not.toContain('/settings')
    expect(container.textContent).not.toMatch(/Settings/)
  })

  it('names both real causes, not just the missing upload', () => {
    // A user who has uploaded and is looking at an empty FY needs the second
    // sentence; the first alone reads as "you have no data" and is wrong.
    renderEmpty()

    expect(screen.getByText(/Start by uploading your transaction data/)).toBeInTheDocument()
    expect(screen.getByText(/Widen the selected date range/)).toBeInTheDocument()
  })

  it('matches the sibling trend section wording for the shared cause', () => {
    // Both sections empty for the same reasons; divergent copy is how the
    // Settings pointer survived here after the sibling was fixed.
    renderEmpty()

    expect(screen.getByText('No income data available')).toBeInTheDocument()
  })
})

/**
 * Guards the Dashboard's income-vs-spending panel.
 *
 * The Dashboard had only two pies, which answer "what share of my money went
 * where" and cannot answer "is it getting worse" at all. This panel adds the
 * per-month comparison.
 *
 * These assert the accessible data table the chart renders beside its SVG,
 * plus the partial-month disclosure, which is the part that would silently
 * mislead if it regressed. Zooming and the plotted window are covered in
 * MonthlyFlowChartRange.test.tsx.
 */

import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { MonthlyFlowDatum } from '@/hooks/useDashboardMetrics'
import { formatChartDate } from '@/lib/chartDateLabels'

import MonthlyFlowChart from '../MonthlyFlowChart'

const MONTHS: MonthlyFlowDatum[] = [
  { month: '2026-05', label: 'May 26', income: 190_971, expense: 71_456 },
  { month: '2026-06', label: 'Jun 26', income: 203_332, expense: 110_038 },
  { month: '2026-07', label: 'Jul 26', income: 190_648, expense: 93_736 },
]

const AUGUST: MonthlyFlowDatum = { month: '2026-08', label: 'Aug 26', income: 12_000, expense: 34_000 }

describe('MonthlyFlowChart', () => {
  it('exposes every month through the accessible data table', () => {
    render(<MonthlyFlowChart data={MONTHS} soFar={null} />)

    const table = screen.getByRole('table', { hidden: true })
    expect(table).toBeInTheDocument()
    for (const row of MONTHS) {
      expect(screen.getByText(formatChartDate(row.month))).toBeInTheDocument()
    }
  })

  it('names the in-progress month and marks its row, outside the totals', () => {
    render(<MonthlyFlowChart data={MONTHS} soFar={AUGUST} />)

    expect(screen.getByText(/August 2026 is still in progress/)).toBeInTheDocument()
    expect(screen.getByText(`${formatChartDate('2026-08')} (so far)`)).toBeInTheDocument()
    expect(screen.getByText('3 months')).toBeInTheDocument()
  })

  it('says nothing about partial months when every month is complete', () => {
    render(<MonthlyFlowChart data={MONTHS} soFar={null} />)

    expect(screen.queryByText(/still in progress/)).not.toBeInTheDocument()
  })

  it('explains itself when the period holds no complete month', () => {
    render(<MonthlyFlowChart data={[]} soFar={AUGUST} />)

    expect(screen.getByText('Not enough complete months')).toBeInTheDocument()
  })

  it('carries an accessible name for the chart', () => {
    render(<MonthlyFlowChart data={MONTHS} soFar={null} />)

    expect(
      screen.getByRole('img', { name: 'Monthly income versus spending bar chart' }),
    ).toBeInTheDocument()
  })
})

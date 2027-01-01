import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { useMotionStore } from '@/store/motionStore'

import TaxYearChart from '../TaxYearChart'
import { shortFyLabel } from '../taxChartLayout'
import type { TaxPlanningModel } from '../../useTaxPlanning'

const planning = {
  fyList: ['FY 2025-26', 'FY 2024-25'],
  transactionsByFY: {},
  multiYearProjections: [
    { fy: '2024-25', grossTaxable: 1_500_000, cashDeductions: 0 },
    { fy: '2025-26', grossTaxable: 3_000_000, cashDeductions: 0 },
  ],
  currentFYLabel: 'FY 2025-26',
  regimeOverride: null,
  preferredRegime: 'new',
  salaryIsNetOfTds: true,
} as TaxPlanningModel

function renderAtWidth(width: number) {
  Object.defineProperty(globalThis.window, 'innerWidth', { value: width, configurable: true })
  return render(<TaxYearChart planning={planning} />)
}

describe('TaxYearChart', () => {
  const originalWidth = globalThis.window.innerWidth
  const originalMode = useMotionStore.getState().mode

  // Reduced motion paints final geometry at once, so the path is the settled line.
  beforeEach(() => useMotionStore.getState().setMode('reduced'))
  afterEach(() => {
    // Unmount first, so restoring the motion mode does not re-render a mounted chart.
    cleanup()
    Object.defineProperty(globalThis.window, 'innerWidth', { value: originalWidth, configurable: true })
    useMotionStore.getState().setMode(originalMode)
  })

  it('draws one value scale and states the running total as a figure', () => {
    const { container } = renderAtWidth(1024)

    expect(container.querySelectorAll('svg text[text-anchor="start"]')).toHaveLength(0)
    expect(screen.getByText('Cumulative through FY 2025-26')).toBeInTheDocument()
    expect(screen.getAllByText('₹6,10,600.00').length).toBeGreaterThan(0)
    expect(screen.getByText('FY 2024-25', { selector: 'svg text' })).toBeInTheDocument()
  })

  it('shortens the fiscal years on a phone axis', () => {
    renderAtWidth(320)

    expect(screen.getByText('24-25')).toBeInTheDocument()
  })

  it('shortens two-year fiscal labels for phones', () => {
    expect(shortFyLabel('FY 2024-25')).toBe('24-25')
    expect(shortFyLabel('FY 2024')).toBe('2024')
  })
})

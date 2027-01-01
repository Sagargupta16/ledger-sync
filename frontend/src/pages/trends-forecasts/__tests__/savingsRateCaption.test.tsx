/**
 * Guards the wording of the Savings Rate Trend card.
 *
 * It draws two readings: a bar per completed month (that month's own rate) and
 * a line that is cumulative to date (every rupee earned and spent from the start
 * of the window). The card once captioned the cumulative series "each month",
 * so a converging line looked like months that had stopped changing. The caption,
 * the accessible name and the table must each say which reading is which.
 */

import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it } from 'vitest'

import SavingsRateSection from '../components/SavingsRateSection'

/**
 * jsdom has no IntersectionObserver and the section root uses motion's
 * `whileInView`, which constructs one on mount. Children render either way --
 * only the entry animation is skipped.
 */
beforeAll(() => {
  if (globalThis.IntersectionObserver === undefined) {
    class NoopIntersectionObserver implements IntersectionObserver {
      readonly root = null
      readonly rootMargin = ''
      readonly scrollMargin = ''
      readonly thresholds: readonly number[] = []
      disconnect() {}
      observe() {}
      unobserve() {}
      takeRecords(): IntersectionObserverEntry[] {
        return []
      }
    }
    Object.defineProperty(globalThis, 'IntersectionObserver', {
      value: NoopIntersectionObserver,
      writable: true,
    })
  }
})

const MONTHS = [
  { month: '2026-05', income: 0, expenses: 20000, surplus: -20000, rawSavingsRate: null },
  { month: '2026-06', income: 100000, expenses: 55000, surplus: 45000, rawSavingsRate: 45 },
]

/** The running rate converges as the denominator grows; it does not restart each month. */
const DATA = [
  { date: '2026-06-10', savingsRate: 60 },
  { date: '2026-06-30', savingsRate: 40 },
  { date: '2026-07-10', savingsRate: 30 },
]

function renderSection() {
  return render(
    <SavingsRateSection isLoading={false} months={MONTHS} data={DATA} savingsGoalPercent={20} />,
  )
}

describe('SavingsRateSection wording', () => {
  it('says the bars are per month and the line runs from the start of the range', () => {
    renderSection()

    expect(
      screen.getByText('% of income saved in each completed month; the line is the running % from the start of the range'),
    ).toBeInTheDocument()
  })

  it('labels the headline cumulative and reads it to date', () => {
    renderSection()

    expect(screen.getByText('Latest cumulative rate')).toBeInTheDocument()
    expect(screen.getByText('30.0%')).toBeInTheDocument()
  })

  it('agrees with the accessible name', () => {
    renderSection()

    expect(
      screen.getByRole('img', {
        name: 'Monthly savings rate as bars against the savings goal, with the running rate to date as a line',
      }),
    ).toBeInTheDocument()
  })

  it('keeps the two readings in separate table columns, with no rate for a month without income', () => {
    renderSection()

    expect(screen.getByRole('row', { name: 'June 2026 45.0% 40.0%' })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: 'May 2026 No income Not available' })).toBeInTheDocument()
  })
})

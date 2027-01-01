import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeAll, describe, expect, it } from 'vitest'

import { useDemoStore } from '@/store/demoStore'

import MerchantIntelligencePage from '../MerchantIntelligencePage'

/**
 * End-to-end demo-mode probe for `/merchants`.
 *
 * Unlike `renderProbe`, this seeds NOTHING: demo mode is switched on and the
 * page's own TanStack hook issues a real axios GET, which the demo interceptor
 * in `services/api/client.ts` answers from
 * `generateDemoMerchantIntelligence`. That is the exact path a user hitting
 * /merchants in demo mode takes, so it is the only way to prove the served
 * payload carries `label_kind` -- a hand-written row would prove the test's own
 * fixture, not the generator.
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
  useDemoStore.setState({ isDemoMode: true })
})

function renderInDemoMode() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <MerchantIntelligencePage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('/merchants in demo mode', () => {
  it('shows no kind switch when every payee is the same kind', async () => {
    renderInDemoMode()

    await screen.findByRole('button', { name: 'Recurring only' }, { timeout: 5000 })
    // Demo rows are all notes, so "All" and "Notes" would be the same set.
    expect(screen.queryByRole('button', { name: /^(All|Notes|Unclassified)/ })).not.toBeInTheDocument()
  })

  it('drops the pre-label_kind honesty banner', async () => {
    renderInDemoMode()
    await screen.findByRole('button', { name: 'Recurring only' }, { timeout: 5000 })
    // Demo mode is not a stale rollup, so it must not claim to be one.
    expect(screen.queryByText(/predates payee classification/)).not.toBeInTheDocument()
  })

  it('badges rows as notes rather than leaving them unlabelled', async () => {
    renderInDemoMode()
    await screen.findByRole('button', { name: 'Recurring only' }, { timeout: 5000 })
    expect(
      screen.getAllByTitle('Raw transaction note, not a confirmed payee. This is what was bought.')
        .length,
    ).toBeGreaterThan(0)
  })
})

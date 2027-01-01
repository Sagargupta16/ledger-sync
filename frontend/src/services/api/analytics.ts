import type { TimeRange } from '@/types'
import { apiClient } from './client'

export interface TrendsData {
  monthly_trends: Array<{
    month: string
    income: number
    expenses: number
    surplus: number
  }>
  surplus_trend: Array<{ month: string; surplus: number }>
  consistency_score: number
  /**
   * False when `consistency_score` is the backend's undefined-case sentinel
   * rather than a measurement. A coefficient of variation needs two months and a
   * non-zero mean; outside that the score is a flat 100, which reads as the BEST
   * possible result. Never render the score without checking this.
   */
  consistency_measurable: boolean
}

/**
 * Every method here sends only parameters its endpoint actually declares.
 *
 * FastAPI silently DROPS an unknown query param -- no 422, no warning -- so a
 * call that sends one compiles, type-checks, returns 200, and quietly ignores
 * the thing the caller asked for. `__tests__/analyticsParamContract.test.ts`
 * pins each method's params against the backend signature; read that file's
 * `DECLARED_PARAMS` before adding a param here.
 */
export const analyticsService = {
  getTrends: async (timeRange: TimeRange = 'all_time') => {
    const response = await apiClient.get<TrendsData>('/api/analytics/trends', {
      params: { time_range: timeRange },
    })
    return response.data
  },
}

/**
 * `GET /api/analytics/wrapped`, the four `/charts/*` endpoints and
 * `/insights/generated` had no client caller, and were removed from the backend
 * on 2026-10-21. Untyped dead wrappers are how the `GeneratedInsight` response
 * shape drifted wrong on every single field without a compile error: nothing
 * consumed it, so nothing disagreed.
 *
 * When a page needs a new endpoint, add a typed method here together with its
 * params in `DECLARED_PARAMS` in `__tests__/analyticsParamContract.test.ts`.
 */

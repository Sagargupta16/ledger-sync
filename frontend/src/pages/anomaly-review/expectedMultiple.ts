import type { Anomaly } from '@/hooks/api/useAnalyticsV2'

/** How many times the expected amount was seen; null when there is no expected amount to divide by. */
export function expectedMultiple({ actual_value: actual, expected_value: expected }: Anomaly): number | null {
  if (actual == null || expected == null || expected <= 0) return null
  return Math.abs(actual) / expected
}

/** The bars' shared right end: the worst finding, and never under 10 so a mild list does not look extreme. */
export function multipleScale(anomalies: readonly Anomaly[]): number {
  return anomalies.reduce((max, anomaly) => Math.max(max, expectedMultiple(anomaly) ?? 0), 10)
}

import { colors } from '@/constants/colors'
import type { CreditCardUtilizationStatus } from '@/lib/finance/creditCardUtilization'

interface UtilizationTier {
  readonly status: CreditCardUtilizationStatus
  /** Top of the band, as `getCreditCardUtilizationStatus` draws it. */
  readonly upTo: number
  readonly range: string
  readonly label: string
  readonly fill: string
  readonly text: string
}

/** The one list of utilization bands: the bars' zones and fills, the figures and the legend all read it. */
export const UTILIZATION_TIERS: readonly UtilizationTier[] = [
  { status: 'low', upTo: 30, range: 'Up to 30%', label: 'Excellent', fill: colors.app.green, text: 'text-app-green' },
  { status: 'medium', upTo: 50, range: '30-50%', label: 'Good', fill: colors.app.blue, text: 'text-app-blue' },
  { status: 'high', upTo: 75, range: '50-75%', label: 'Reduce', fill: colors.app.yellow, text: 'text-app-yellow' },
  { status: 'critical', upTo: 100, range: 'Over 75%', label: 'Critical', fill: colors.app.red, text: 'text-app-red' },
]

/** A band's pale zone behind a bar and behind its legend cell. */
export const tierTint = (fill: string) => `color-mix(in srgb, ${fill} 18%, transparent)`

export const UTILIZATION_BANDS = UTILIZATION_TIERS.map(({ upTo, fill }) => ({ upTo, color: tierTint(fill) }))

export const tierOf = (status: CreditCardUtilizationStatus): UtilizationTier =>
  UTILIZATION_TIERS.find((tier) => tier.status === status) ?? UTILIZATION_TIERS[0]

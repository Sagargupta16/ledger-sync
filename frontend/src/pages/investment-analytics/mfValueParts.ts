import type { SplitPart } from '@/components/shared/SplitBar'
import { colors } from '@/constants/colors'
import type { MfHoldingsResponse } from '@/services/api/cas'

/** Value of the schemes whose statement carries no cost. */
export const NO_COST_FILL = colors.text.quaternary

/**
 * The bar behind the market value. With a gain it is cost plus gain; with a loss
 * the cost is the longer side, so the bar is what is left of it plus the part
 * that is gone. Cost and gain cover only schemes that have both, and the value
 * of the rest follows as its own part. Empty when no scheme has a cost.
 */
export function mfValueParts({ cost, gain, current_value }: MfHoldingsResponse['summary']): SplitPart[] {
  if (cost === null || gain === null) return []
  const uncosted = current_value - (cost + gain)
  return [
    gain >= 0
      ? { label: 'Cost', value: cost, fill: colors.app.blue }
      : { label: 'Left of the cost', value: cost + gain, fill: colors.app.blue },
    gain >= 0
      ? { label: 'Gain', value: gain, fill: colors.app.green }
      : { label: 'Loss', value: -gain, fill: colors.app.red },
    // Under a rupee is rounding between the three totals, not a scheme.
    ...(uncosted >= 1 ? [{ label: 'Value with no cost on file', value: uncosted, fill: NO_COST_FILL }] : []),
  ]
}

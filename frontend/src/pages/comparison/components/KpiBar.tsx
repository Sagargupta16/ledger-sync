import ProgressBar from '@/components/shared/ProgressBar'
import { colors } from '@/constants/colors'

interface KpiBarProps {
  readonly value: number
  /** End of the scale the tile's two bars share. */
  readonly max: number
  readonly color: string
  readonly faded?: boolean
  readonly ariaLabel: string
}

/** One period's thin bar inside a comparison tile. Length is magnitude, and a negative figure turns red. */
export function KpiBar({ value, max, color, faded = false, ariaLabel }: KpiBarProps) {
  return (
    <ProgressBar
      value={Math.abs(value)}
      max={max}
      color={value < 0 ? colors.app.red : color}
      height={6}
      className={faded ? 'opacity-50' : ''}
      ariaLabel={ariaLabel}
    />
  )
}

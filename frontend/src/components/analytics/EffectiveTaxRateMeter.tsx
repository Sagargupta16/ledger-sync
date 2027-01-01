import { ProgressBar } from '@/components/shared'
import { colors } from '@/constants/colors'
import { formatCurrency, formatPercent } from '@/lib/formatters'

interface EffectiveTaxRateMeterProps {
  readonly rate: number
  readonly tax?: number
  readonly income: number
}

/** Where the rate lands on a 0 to 35% track; the tick marks the 30% top slab. */
export default function EffectiveTaxRateMeter({ rate, tax, income }: EffectiveTaxRateMeterProps) {
  return (
    <>
      <ProgressBar
        value={rate}
        max={35}
        target={30}
        color={colors.app.orange}
        bands={[
          { upTo: (15 / 35) * 100, color: 'color-mix(in srgb, var(--mark-green) 10%, transparent)' },
          { upTo: (25 / 35) * 100, color: 'color-mix(in srgb, var(--mark-orange) 10%, transparent)' },
          { upTo: 100, color: 'color-mix(in srgb, var(--mark-red) 10%, transparent)' },
        ]}
        ariaLabel={`Effective tax rate ${formatPercent(rate)} of gross taxable income`}
        className="mt-3"
      />
      {/* Six sevenths of the track is the 30% tick, where the first cell ends. */}
      <div aria-hidden="true" className="mt-1 grid grid-cols-[6fr_1fr] text-caption tabular-nums text-muted-foreground">
        <span className="flex justify-between"><span>0%</span><span>30% top slab</span></span>
        <span className="text-right">35%</span>
      </div>
      {tax !== undefined && (
        <p className="mt-2 text-overline text-text-tertiary">
          {formatCurrency(tax)} on {formatCurrency(income)} gross
        </p>
      )}
    </>
  )
}

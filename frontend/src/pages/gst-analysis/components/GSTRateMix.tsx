/** "Rate mix" panel of the GST page: estimated GST split by slab as one bar, with the slabs listed below it. */

import { motion } from 'motion/react'

import SplitBar from '@/components/shared/SplitBar'
import { Money } from '@/components/ui'
import { fadeUpItem } from '@/constants/animations'
import { formatPercent } from '@/lib/formatters'
import type { GSTSlabBreakdown } from '@/lib/gstCalculator'

import { gstSlabCssColor } from '../constants'

interface Props {
  readonly totalGST: number
  readonly taxableSlabs: readonly GSTSlabBreakdown[]
}

const shareLabel = (share: number) => (share > 0 && share < 1 ? '<1%' : formatPercent(share, false, 0))

export default function GSTRateMix({ totalGST, taxableSlabs }: Props) {
  return (
    <motion.div variants={fadeUpItem} className="ledger-panel flex min-w-0 flex-col p-panel">
      <h3 className="text-panel-title text-foreground">Estimated GST by slab</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Share of estimated GST across applied tax rates
      </p>
      <SplitBar
        className="mt-5 [&>span]:rounded-md"
        height={96}
        parts={taxableSlabs.map((slab) => ({
          label: `${slab.slab}%`,
          value: slab.gstAmount,
          fill: gstSlabCssColor(slab.slab),
        }))}
      />
      <ul aria-label="GST by tax rate" className="mt-4 flex grow flex-col divide-y divide-border/60">
        {taxableSlabs.map((slab) => (
          <li key={slab.slab} className="flex items-center gap-3 py-3">
            <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: gstSlabCssColor(slab.slab) }} />
            <span className="text-sm font-medium tabular-nums text-foreground">{slab.slab}% slab</span>
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">
              {shareLabel(totalGST > 0 ? (slab.gstAmount / totalGST) * 100 : 0)}
            </span>
            <Money value={slab.gstAmount} width="sm" />
          </li>
        ))}
      </ul>
    </motion.div>
  )
}

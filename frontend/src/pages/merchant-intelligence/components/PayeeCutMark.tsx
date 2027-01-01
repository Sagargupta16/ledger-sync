import { motion } from 'motion/react'

import { useCartesian, useChartFrame } from '@/components/charts/chartContext'
import { chartTransition } from '@/components/charts/chartMotion'
import { ReferenceDot, ReferenceLine } from '@/components/charts/References'
import { formatPercent } from '@/lib/formatters'

interface PayeeCutMarkProps {
  /** Payees it takes to reach the threshold; also the rank the dot sits on. */
  readonly count: number
  readonly total: number
  /** Cumulative percent at that rank. */
  readonly share: number
  readonly threshold: number
  readonly color: string
}

/** The seconds the kit's reference dot needs before its label follows. */
const LABEL_DELAY = 1.1

/** The point where the curve reaches the threshold, labelled inside the area so the line never crosses it. */
export default function PayeeCutMark({ count, total, share, threshold, color }: PayeeCutMarkProps) {
  const { category, value, plot } = useCartesian()
  const { animate, entered } = useChartFrame()
  const x = category.center(count)
  const toRight = x < plot.x + plot.width * 0.6
  const textX = x + (toRight ? 12 : -12)
  const textY = value(share) + (toRight ? 24 : 44)

  return (
    <g>
      <ReferenceLine value={threshold} />
      <ReferenceLine category={String(count)} color={color} />
      <ReferenceDot category={String(count)} value={share} color={color} r={5} />
      <motion.text
        x={textX}
        y={textY}
        textAnchor={toRight ? 'start' : 'end'}
        fontSize={12}
        className="fill-foreground font-semibold"
        initial={false}
        animate={{ opacity: entered ? 1 : 0 }}
        transition={chartTransition('update', animate, LABEL_DELAY)}
      >
        {count} of {total} {total === 1 ? 'payee' : 'payees'}
        <tspan x={textX} dy="1.4em" className="fill-muted-foreground font-normal">{count === 1 ? 'reaches' : 'reach'} {formatPercent(share)}</tspan>
      </motion.text>
    </g>
  )
}

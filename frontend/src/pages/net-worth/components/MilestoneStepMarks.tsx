import { motion } from 'motion/react'

import { useCartesian, useChartFrame } from '@/components/charts/chartContext'
import { CHART_MOTION, chartTransition, staggerDelay } from '@/components/charts/chartMotion'
import { colors, cssVar } from '@/constants/colors'
import { formatMonthKey } from '@/lib/dateUtils'

import { formatMonthsAway, type StairStep } from '../milestoneStairs'

const FONT = 11
/** Average glyph advance at FONT px, to keep labels clear of each other and of the plot edges. */
const CHAR = 6.4
const GAP = 7
const LINE = 14
/** Radius of the largest dot. */
const DOT = 6

interface PlacedLabel {
  readonly x: number
  readonly y: number
  readonly width: number
}

/** A dot at the corner of each step with its target beside it; the next target also gets its date. */
export default function MilestoneStepMarks({ steps }: Readonly<{ steps: readonly StairStep[] }>) {
  const { category, value, plot } = useCartesian()
  const { animate, entered } = useChartFrame()

  const placed = steps
    .flatMap((step) => {
      const index = category.keys.indexOf(step.month)
      if (index < 0) return []
      // LineSeries' step curve rises halfway between two months, so the corner sits there.
      const x = index === 0 ? category.center(0) : (category.center(index - 1) + category.center(index)) / 2
      return [{ ...step, x, y: value(step.row.value) }]
    })
  const taken: PlacedLabel[] = []
  // Tallest first, so a crowded stretch keeps the label of its highest target.
  const marks = [...placed]
    .sort((a, b) => b.row.value - a.row.value)
    .map((mark) => {
      if (mark.isNext) return { ...mark, label: null }
      const width = mark.row.label.length * CHAR
      const left = mark.x - GAP - width
      // Left of the riser the space above the lower tread is free; at the axis the label goes on top.
      const spot = left < plot.x ? { x: mark.x + GAP, y: mark.y - GAP - 2, width } : { x: left, y: mark.y + 4, width }
      const clear = taken.every((other) =>
        Math.abs(other.y - spot.y) >= LINE || spot.x + spot.width < other.x || other.x + other.width < spot.x)
        && placed.every((other) =>
          other.row === mark.row || Math.abs(other.y + 4 - spot.y) >= LINE - 2 || other.x + DOT < spot.x || other.x - DOT > spot.x + spot.width)
      if (clear) taken.push(spot)
      return { ...mark, label: clear ? spot : null }
    })
    .sort((a, b) => a.x - b.x)

  return (
    <g className="pointer-events-none">
      {marks.map(({ row, x, y, isNext, label }, index) => {
        const done = row.status === 'achieved'
        const dipped = done && row.stableSince === null
        const ink = dipped ? colors.app.yellow : colors.app.blue
        return (
          <motion.g
            key={row.value}
            initial={false}
            animate={{ opacity: entered ? 1 : 0 }}
            transition={chartTransition('hover', animate, CHART_MOTION.draw * 0.4 + staggerDelay(index, marks.length))}
          >
            <circle
              cx={x}
              cy={y}
              r={isNext ? DOT : 4}
              strokeWidth={2}
              style={{ fill: done || isNext ? ink : cssVar('--color-card'), stroke: done || isNext ? cssVar('--color-card') : ink }}
            />
            {label && (
              <text x={label.x} y={label.y} fontSize={FONT} style={{ fill: done ? colors.text.secondary : colors.text.tertiary }}>
                {row.label}
              </text>
            )}
            {isNext && row.date && <NextLabel label={row.label} when={formatMonthKey(row.date)} distance={row.distance} x={x} y={y} right={plot.x + plot.width} />}
          </motion.g>
        )
      })}
    </g>
  )
}

interface NextLabelProps {
  readonly label: string
  readonly when: string
  readonly distance: number | null
  readonly x: number
  readonly y: number
  /** Right edge of the plot. */
  readonly right: number
}

/** Target, month and distance under the next step, where the stairs leave room to its right; narrow plots stack them. */
function NextLabel({ label, when, distance, x, y, right }: NextLabelProps) {
  const away = distance === null ? '' : formatMonthsAway(distance)
  const distanceText = away === 'this month' || away === '' ? '' : `in ${away}`
  const details = distanceText ? [when, distanceText] : [when]
  const oneLine = details.join(', ')
  const at = x + GAP + 2
  const lines = at + oneLine.length * CHAR <= right ? [oneLine] : details
  return (
    <text x={at} y={y + LINE + 6} fontSize={FONT}>
      <tspan className="font-semibold" style={{ fill: colors.text.primary }}>Next {label}</tspan>
      {lines.map((line) => <tspan key={line} x={at} dy={LINE} style={{ fill: colors.text.secondary }}>{line}</tspan>)}
    </text>
  )
}

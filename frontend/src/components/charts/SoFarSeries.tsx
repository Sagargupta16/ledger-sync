/**
 * The month in progress on a line chart: a faded dashed step from the last
 * finished month to a dot at its total so far. Rows come from `withMonthSoFar`;
 * add `SO_FAR_SERIES` to the chart's `series` so the axis covers them.
 */

import AreaSeries from './AreaSeries'
import LineSeries from './LineSeries'

const FADED = 0.5

interface SoFarSeriesProps {
  /** The colour of the series it continues. */
  readonly color: string
  readonly seriesIndex?: number
}

export default function SoFarSeries({ color, seriesIndex = 1 }: SoFarSeriesProps) {
  return (
    <>
      <AreaSeries
        dataKey="soFarLine"
        color={color}
        strokeWidth={2}
        dash="2 5"
        opacity={FADED}
        fillOpacity={0.08}
        showDots={false}
        activeDot={false}
        seriesIndex={seriesIndex}
      />
      {/* One point, which LineSeries marks with a dot. */}
      <LineSeries dataKey="soFar" color={color} opacity={FADED} seriesIndex={seriesIndex} />
    </>
  )
}

/** Its entry in a chart's series list. */
export function SoFarLegendItem({ color, label }: { readonly color: string; readonly label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className="w-5 border-t-2 border-dotted opacity-60" style={{ borderColor: color }} aria-hidden="true" />
      {label}
    </li>
  )
}

import { getTodayKey } from '@/lib/dateUtils'

import type { DayCell } from './DayOfWeekChart'
import type { HeatmapMode } from '../types'
import { weekCount, type HeatmapScale } from '../heatmapUtils'
import HeatmapCell from './HeatmapCell'
import type { HeatmapLevelKey } from './heatmapLevels'
import type { HeatmapCellHandlers } from './useHeatmapControls'
import type { HeatmapMotion } from './useHeatmapMotion'

interface Props {
  grid: DayCell[]
  mode: HeatmapMode
  modeScale: HeatmapScale
  keyboardDate?: string | null
  selectedDate?: string | null
  highlightKey?: HeatmapLevelKey | null
  timing?: HeatmapMotion
  handlers?: HeatmapCellHandlers
}

export default function HeatmapWeeks({
  grid,
  mode,
  modeScale,
  keyboardDate,
  selectedDate,
  highlightKey,
  timing,
  handlers,
}: Readonly<Props>) {
  const totalWeeks = weekCount(grid)
  const todayKey = getTodayKey()
  const keyboardAnchor =
    grid.find((cell) => cell.date === keyboardDate && cell.date <= todayKey) ??
    grid.find((cell) => cell.isToday && cell.date <= todayKey) ??
    grid.find((cell) => cell.date <= todayKey)
  const weeks: React.ReactNode[] = []

  for (let w = 0; w < totalWeeks; w++) {
    const weekCells = grid.filter((c) => c.weekIndex === w)
    weeks.push(
      <div key={w} className="flex min-w-[13px] flex-1 flex-col gap-0.5">
        {Array.from({ length: 7 }, (_, dow) => {
          const cell = weekCells.find((c) => c.dayOfWeek === dow)
          if (!cell) return <div key={dow} className="aspect-square w-full" />
          // Keyed by grid position, not date: a new period reuses the element,
          // so its colour sweeps to the new value instead of remounting.
          return (
            <HeatmapCell
              key={dow}
              cell={cell}
              mode={mode}
              modeScale={modeScale}
              isKeyboardAnchor={cell.date === keyboardAnchor?.date}
              isSelected={cell.date === selectedDate}
              highlightKey={highlightKey}
              timing={timing}
              totalWeeks={totalWeeks}
              {...handlers}
            />
          )
        })}
      </div>,
    )
  }

  return <>{weeks}</>
}

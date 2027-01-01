import { motion } from 'motion/react'

import { chartTransition, staggerDelay } from '@/components/charts/chartMotion'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'

import { DAY_NAMES, type InsightDescriptor } from './quickInsightsData'
import SignalPanel from './SignalPanel'

/** Monday first; the numbers are the API's weekdays, where Sunday is 0. */
const WEEK = [1, 2, 3, 4, 5, 6, 0]

/** The week in a row with its busiest spending day lit. */
export default function WeekdayStrip({ item, peakDay }: Readonly<{ item: InsightDescriptor; peakDay: number }>) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  return (
    <SignalPanel title={item.title} value={item.value} index={2}>
      <div aria-hidden="true" className="grid grid-cols-7 gap-1.5">
        {WEEK.map((day, i) => (
          <motion.span
            key={day}
            className={cn(
              'grid h-14 place-items-center rounded-full text-xs font-medium',
              day === peakDay ? 'bg-app-orange text-[var(--color-background)]' : 'bg-[var(--overlay-3)] text-muted-foreground',
            )}
            initial={reduced ? false : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={chartTransition('update', !reduced, staggerDelay(i, WEEK.length))}
          >
            {DAY_NAMES[day].slice(0, 3)}
          </motion.span>
        ))}
      </div>
      <p className="text-xs leading-5 tabular-nums text-muted-foreground">{item.subtitle}</p>
    </SignalPanel>
  )
}

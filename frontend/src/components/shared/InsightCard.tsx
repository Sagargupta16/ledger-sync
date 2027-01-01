import { motion } from 'motion/react'

import { EASING } from '@/constants/animations'
import { useAnimatedValue } from '@/hooks/useAnimatedValue'
import { useMotionStore } from '@/store/motionStore'

import type { InsightDescriptor } from './quickInsightsData'

export default function InsightCard({
  item,
  emphasis = false,
  index = 0,
  stackBelowSm = false,
}: Readonly<{
  item: InsightDescriptor
  emphasis?: boolean
  index?: number
  /** Icon above the text on phones, where two tiles share a row and a side icon left the figure 99 px. */
  stackBelowSm?: boolean
}>) {
  // Format-preserving count-up; settles on the exact formatted string. Its
  // frames go into the motion.dd text, so the card renders once per value.
  const animatedValue = useAnimatedValue(item.value)
  const reduceMotion = useMotionStore((state) => state.mode === 'reduced')
  const reveal = {
    initial: reduceMotion ? false as const : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: reduceMotion ? 0 : 0.32,
      delay: reduceMotion ? 0 : Math.min(index * 0.04, 0.16),
      ease: EASING.cinematic,
    },
  }

  if (emphasis) {
    return (
      <motion.div {...reveal} className="@container ledger-cell flex min-h-36 flex-col p-4">
        <dl className="flex flex-1 flex-col">
          <dt className="flex items-start justify-between gap-3">
            <span className="min-w-0 text-xs font-medium leading-5 text-muted-foreground">
              {item.title}
            </span>
            <item.icon className={`mt-0.5 size-4 shrink-0 ${item.color}`} aria-hidden="true" />
          </dt>
          <motion.dd
            className="ledger-figure mt-4 break-words text-xl font-semibold leading-tight text-foreground tabular-nums @min-[14rem]:text-2xl"
            title={item.value}
          >
            {animatedValue}
          </motion.dd>
          {item.subtitle && (
            <dd className="mt-2 break-words text-xs leading-5 text-text-tertiary tabular-nums" title={item.subtitle}>
              {item.subtitle}
            </dd>
          )}
        </dl>
      </motion.div>
    )
  }

  return (
    <motion.div
      {...reveal}
      className={`ledger-cell flex min-h-28 min-w-[min(100%,13rem)] basis-52 items-start p-4 ${
        stackBelowSm ? 'flex-col gap-2 sm:flex-row sm:gap-3' : 'gap-3'
      }`}
    >
      <div className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${item.bg}`}>
        <item.icon className={`size-3.5 ${item.color}`} aria-hidden="true" />
      </div>
      <dl className="min-w-0 flex-1">
        <dt className="text-xs leading-5 text-muted-foreground">{item.title}</dt>
        <motion.dd className="ledger-figure mt-1 break-words text-base font-semibold leading-6 text-foreground tabular-nums" title={item.value}>
          {animatedValue}
        </motion.dd>
        {item.subtitle && (
          <dd className="mt-1 break-words text-xs leading-5 text-text-tertiary tabular-nums" title={item.subtitle}>
            {item.subtitle}
          </dd>
        )}
      </dl>
    </motion.div>
  )
}

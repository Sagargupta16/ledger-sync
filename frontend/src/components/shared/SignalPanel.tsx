import type { ReactNode } from 'react'

import { motion } from 'motion/react'

import { EASING } from '@/constants/animations'
import { useAnimatedValue } from '@/hooks/useAnimatedValue'
import { useMotionStore } from '@/store/motionStore'

/** A drawn behaviour signal: its name and figure on top, the picture filling the rest. */
export default function SignalPanel({ title, value, index, children }: Readonly<{
  title: string
  value: string
  index: number
  children: ReactNode
}>) {
  const animatedValue = useAnimatedValue(value)
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  return (
    <motion.section
      aria-label={title}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.32, delay: reduced ? 0 : index * 0.05, ease: EASING.cinematic }}
      className="ledger-panel flex min-w-0 flex-col p-panel"
    >
      <h4 className="text-xs leading-5 text-muted-foreground">{title}</h4>
      <motion.p className="ledger-figure mt-1 text-xl font-semibold leading-tight tabular-nums text-foreground">{animatedValue}</motion.p>
      <div className="mt-4 flex flex-1 flex-col justify-between gap-3">{children}</div>
    </motion.section>
  )
}

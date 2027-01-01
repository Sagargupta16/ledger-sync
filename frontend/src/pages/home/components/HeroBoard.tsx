import { useRef } from 'react'
import { motion, useInView, type Variants } from 'motion/react'

import { EASING } from '@/constants/animations'
import { useMotionStore } from '@/store/motionStore'

import { MoneyFlow } from './MoneyFlow'
import { NetWorthTile } from './NetWorthTile'
import { SampleCashflowChart } from './SampleCashflowChart'
import { SavingsTile } from './SavingsTile'

const board: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.09, delayChildren: 0.25 } },
}

const tile: Variants = {
  hidden: { opacity: 0, y: 36, scale: 0.97 },
  shown: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.8, ease: EASING.cinematic } },
}

interface HeroBoardProps {
  readonly onOpenFlow: () => void
  readonly flowAction: string
}

/** The product, as four tiles of one sample month. */
export function HeroBoard({ onOpenFlow, flowAction }: HeroBoardProps) {
  const reduce = useMotionStore((state) => state.mode === 'reduced')
  const ref = useRef<HTMLDivElement>(null)
  const entered = useInView(ref, { once: true, amount: 0.2 })
  const show = reduce || entered

  return (
    <motion.div
      ref={ref}
      variants={board}
      initial={reduce ? false : 'hidden'}
      animate="shown"
      className="grid gap-tile lg:grid-cols-12"
    >
      <motion.div variants={tile} className="min-w-0 lg:col-span-7">
        <MoneyFlow onOpen={onOpenFlow} action={flowAction} show={show} />
      </motion.div>
      <div className="grid min-w-0 content-start gap-tile lg:col-span-5 lg:grid-rows-[auto_1fr]">
        <div className="grid grid-cols-2 gap-tile">
          <motion.div variants={tile} className="min-w-0">
            <NetWorthTile show={show} reduce={reduce} />
          </motion.div>
          <motion.div variants={tile} className="min-w-0">
            <SavingsTile show={show} reduce={reduce} />
          </motion.div>
        </div>
        <motion.div variants={tile} className="ledger-panel min-w-0 p-panel">
          <SampleCashflowChart show={show} reduce={reduce} />
        </motion.div>
      </div>
    </motion.div>
  )
}

import { useRef, type ComponentType } from 'react'
import { motion, useInView } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'

import { EASING } from '@/constants/animations'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'

import type { ArtProps } from './featureArt'

interface FeatureCardProps {
  readonly title: string
  readonly line: string
  readonly action: string
  readonly Art: ComponentType<ArtProps>
  readonly index: number
  readonly className?: string
  readonly onOpen: () => void
}

/** One promise and its picture; the whole card opens the page behind it. */
export function FeatureCard({ title, line, action, Art, index, className, onOpen }: FeatureCardProps) {
  const reduce = useMotionStore((state) => state.mode === 'reduced')
  const ref = useRef<HTMLLIElement>(null)
  const entered = useInView(ref, { once: true, amount: 0.3 })
  const show = reduce || entered

  return (
    <motion.li
      ref={ref}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      animate={show ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.6, ease: EASING.cinematic, delay: (index % 3) * 0.07 }}
      className={cn('ledger-panel group relative flex min-w-0 flex-col p-5 transition-transform duration-300 sm:p-6', className)}
    >
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-balance text-xl font-semibold tracking-tight text-foreground">{title}</h3>
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--overlay-3)] text-foreground transition-[background-color,color,rotate] duration-300 group-hover:rotate-45 group-hover:bg-primary group-hover:text-primary-foreground"
          aria-hidden="true"
        >
          <ArrowUpRight className="size-4.5" />
        </span>
      </div>
      <p className="mt-2 max-w-md text-pretty text-sm leading-6 text-muted-foreground">{line}</p>
      <div className="my-auto py-6">
        <Art show={show} reduce={reduce} />
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="inline-flex min-h-11 cursor-pointer items-center self-start text-sm font-semibold text-app-blue after:absolute after:inset-0 after:rounded-[var(--radius-lg)] after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[var(--focus-ring)]"
      >
        {action}
      </button>
    </motion.li>
  )
}

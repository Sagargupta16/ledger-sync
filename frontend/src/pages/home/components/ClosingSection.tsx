import { motion } from 'motion/react'
import { ArrowRight, Eye, Upload } from 'lucide-react'

import { EASING } from '@/constants/animations'
import { useMotionStore } from '@/store/motionStore'

import { HOME_BUTTON, HOME_MEASURE, HOME_SECTION } from './homeButton'

const ARCS = [70, 120, 170, 220, 270]

interface ClosingSectionProps {
  readonly isAuthenticated: boolean
  readonly onStart: () => void
  readonly onTryDemo: () => void
}

/** The last word: one filled board and the two ways in. */
export function ClosingSection({ isAuthenticated, onStart, onTryDemo }: ClosingSectionProps) {
  const reduce = useMotionStore((state) => state.mode === 'reduced')

  return (
    <section className={HOME_SECTION}>
      <div className={`${HOME_MEASURE} pb-10 pt-6`}>
        <div className="ledger-panel fill-blue relative overflow-hidden rounded-[2rem] px-6 pb-28 pt-14 sm:rounded-[2.5rem] sm:px-12 sm:py-20 lg:px-16">
          <svg viewBox="0 0 300 300" className="absolute bottom-0 right-0 h-24 sm:h-full" aria-hidden="true">
            {ARCS.map((radius, i) => (
              <motion.path
                key={radius}
                d={`M${300 - radius} 300A${radius} ${radius} 0 0 1 300 ${300 - radius}`}
                fill="none"
                stroke="var(--overlay-3)"
                strokeWidth={26}
                initial={reduce ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ delay: i * 0.1, duration: 1.1, ease: EASING.cinematic }}
              />
            ))}
          </svg>
          <div className="relative max-w-2xl">
            <h2 className="text-balance text-4xl font-semibold leading-[1.02] tracking-[-0.04em] sm:text-6xl">
              Your money, in one clear picture.
            </h2>
            <p className="mt-5 max-w-md text-pretty text-base leading-7">
              {isAuthenticated
                ? 'Bring your latest export and every page catches up.'
                : 'Sign in with Google or GitHub and bring your first file, or look around with sample data.'}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onStart} className={HOME_BUTTON.onFill}>
                <Upload className="size-4" aria-hidden="true" />
                {isAuthenticated ? 'Upload your data' : 'Create free account'}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
              {!isAuthenticated && (
                <button type="button" onClick={onTryDemo} className={HOME_BUTTON.secondary}>
                  <Eye className="size-4" aria-hidden="true" />
                  Explore demo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

import { motion, type Variants } from 'motion/react'
import { ArrowRight, Check, Eye, Target } from 'lucide-react'

import { EASING } from '@/constants/animations'
import { useMotionStore } from '@/store/motionStore'

import { HeroBoard } from './HeroBoard'
import { HOME_BUTTON, HOME_MEASURE, HOME_SECTION } from './homeButton'

const FACTS = [
  'Free and open source',
  'Works with Money Manager Pro',
  'Skips repeated entries',
  'Old and new tax regimes',
  'All your accounts together',
  'Installs on your phone',
  'Light and dark',
]

const copy: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
}

const line: Variants = {
  hidden: { opacity: 0, y: 22 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASING.cinematic } },
}

/** The pen stroke under "every rupee", drawn once the words have landed. */
const stroke: Variants = {
  hidden: { clipPath: 'inset(-100% 100% -100% 0)' },
  shown: { clipPath: 'inset(-100% -2% -100% 0)', transition: { delay: 0.55, duration: 0.9, ease: EASING.cinematic } },
}

interface HeroProps {
  readonly isAuthenticated: boolean
  readonly onGetStarted: () => void
  readonly onTryDemo: () => void
  readonly onOpenFlow: () => void
}

export function Hero({ isAuthenticated, onGetStarted, onTryDemo, onOpenFlow }: HeroProps) {
  const reduce = useMotionStore((state) => state.mode === 'reduced')

  return (
    <section className={HOME_SECTION}>
      <div className={`${HOME_MEASURE} pb-14 pt-10 sm:pb-20 sm:pt-14`}>
        <motion.div
          variants={copy}
          initial={reduce ? false : 'hidden'}
          animate="shown"
          className="grid gap-6 pb-8 sm:pb-10 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-end xl:gap-12"
        >
          <motion.h1
            variants={line}
            className="text-[clamp(1.875rem,9.7vw,5.25rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-foreground"
          >
            See where <br />
            <span className="relative isolate inline-block whitespace-nowrap">
              every rupee
              <motion.svg
                variants={stroke}
                viewBox="0 0 300 16"
                preserveAspectRatio="none"
                className="absolute inset-x-0 -bottom-[0.12em] -z-10 h-[0.16em] w-full overflow-visible"
                aria-hidden="true"
              >
                <path
                  d="M3 11C70 3 150 2 297 8"
                  fill="none"
                  stroke="var(--color-fill-amber)"
                  strokeWidth={7}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </motion.svg>
            </span>{' '}
            goes.
          </motion.h1>

          <motion.div variants={line}>
            <p className="max-w-lg text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Drop in your bank or Money Manager export. Ledger Sync sorts your spending,
              investments and Indian income tax, then draws them so you get it at a glance.
            </p>
            <div className="mt-6 flex flex-col gap-3 min-[420px]:flex-row">
              <button
                type="button"
                onClick={isAuthenticated ? onGetStarted : onTryDemo}
                className={HOME_BUTTON.primary}
              >
                {isAuthenticated ? (
                  <Target className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
                {isAuthenticated ? 'Open dashboard' : 'Try the demo'}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
              {!isAuthenticated && (
                <button type="button" onClick={onGetStarted} className={HOME_BUTTON.secondary}>
                  Get started free
                </button>
              )}
            </div>
            <p className="mt-3 text-sm text-text-tertiary">
              No bank login, no card.{' '}
              {!isAuthenticated && 'The demo opens with sample data, no sign-up.'}
            </p>
          </motion.div>
        </motion.div>

        <HeroBoard onOpenFlow={onOpenFlow} flowAction={isAuthenticated ? 'Open Cash Flow' : 'See Cash Flow in demo'} />

        <ul className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 lg:justify-center" aria-label="At a glance">
          {FACTS.map((fact) => (
            <li
              key={fact}
              className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full bg-[var(--overlay-3)] px-3.5 text-sm text-text-secondary"
            >
              <Check className="size-3.5 shrink-0 text-income" aria-hidden="true" />
              {fact}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

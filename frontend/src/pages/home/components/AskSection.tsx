import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'motion/react'
import { ArrowRight, Sparkles } from 'lucide-react'

import { EASING } from '@/constants/animations'
import { useMotionStore } from '@/store/motionStore'

import { GrowthAnswer, MonthsAnswer, SplitAnswer } from './askAnswers'
import { HOME_MEASURE, HOME_SECTION, HOME_TITLE } from './homeButton'
import { SampleBadge } from './SampleBadge'

const ASKS = [
  {
    question: 'Where did my September pay go?',
    answer: 'Spending took the biggest share at ₹78,000. You still kept ₹97,625 as investments and savings.',
    Picture: SplitAnswer,
  },
  {
    question: 'Which month did I spend the most?',
    answer: 'June, at ₹91,200. That is ₹13,200 above your ₹78,000 average.',
    Picture: MonthsAnswer,
  },
  {
    question: 'What does a ₹10,000 SIP become in 15 years?',
    answer: 'About ₹50.5 lakh if it earns 12% a year. You would have paid in ₹18 lakh of that.',
    Picture: GrowthAnswer,
  },
] as const

const TURN_MS = 6500

interface AskSectionProps {
  readonly isAuthenticated: boolean
  readonly onOpen: () => void
}

/** The AI assistant, shown answering three questions about the sample ledger. */
export function AskSection({ isAuthenticated, onOpen }: AskSectionProps) {
  const reduce = useMotionStore((state) => state.mode === 'reduced')
  const ref = useRef<HTMLDivElement>(null)
  const onScreen = useInView(ref, { amount: 0.4 })
  const [active, setActive] = useState(0)
  const [chosen, setChosen] = useState(false)

  // Turns by itself only while watched, and stops for good once a visitor picks a question.
  useEffect(() => {
    if (!onScreen || chosen || reduce) return
    const timer = setTimeout(() => setActive((i) => (i + 1) % ASKS.length), TURN_MS)
    return () => clearTimeout(timer)
  }, [active, chosen, onScreen, reduce])

  const { question, answer, Picture } = ASKS[active]

  return (
    <section id="ask" className={HOME_SECTION}>
      <div ref={ref} className={`${HOME_MEASURE} grid gap-8 py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-16`}>
        <div>
          <h2 className={HOME_TITLE}>Ask it in plain words. It answers in pictures.</h2>
          <p className="mt-4 max-w-md text-pretty text-base leading-7 text-muted-foreground">
            The assistant looks things up in your own ledger with nineteen tools that can read and
            never change anything.
          </p>
          <div className="mt-7 grid gap-2">
            {ASKS.map((ask, i) => (
              <button
                key={ask.question}
                type="button"
                aria-pressed={i === active}
                onClick={() => {
                  setChosen(true)
                  setActive(i)
                }}
                className="relative min-h-14 rounded-full px-6 py-3 text-left text-base font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {i === active && (
                  <motion.span
                    layoutId="home-ask"
                    className="absolute inset-0 rounded-full border border-border bg-surface-1"
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 38 }}
                  />
                )}
                <span className="relative">{ask.question}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpen}
            className="group mt-4 inline-flex min-h-11 items-center gap-1.5 px-6 text-sm font-semibold text-app-blue focus-visible:rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {isAuthenticated ? 'Open workspace' : 'Sign in to use it'}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </button>
        </div>

        <div className="ink-surface ledger-panel min-h-[28rem] min-w-0 rounded-[2rem] p-5 sm:min-h-[30rem] sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
              <Sparkles className="size-4.5" aria-hidden="true" />
            </span>
            <SampleBadge />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={question}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12, transition: { duration: reduce ? 0 : 0.2 } }}
              transition={{ duration: 0.45, ease: EASING.cinematic }}
            >
              <p className="ml-auto w-fit max-w-[85%] rounded-[1.25rem] rounded-br-md bg-primary px-4 py-2.5 text-base font-medium text-primary-foreground">
                {question}
              </p>
              <p className="mt-5 max-w-[92%] text-pretty text-base leading-7 text-foreground">{answer}</p>
              <div className="mt-6">
                <Picture reduce={reduce} />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}

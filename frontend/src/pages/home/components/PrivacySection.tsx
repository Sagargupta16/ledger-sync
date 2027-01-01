import { useRef } from 'react'
import { motion, useInView } from 'motion/react'
import { ArrowUpRight, Check } from 'lucide-react'

import { EASING } from '@/constants/animations'
import { useMotionStore } from '@/store/motionStore'

import { HOME_MEASURE, HOME_SECTION, HOME_TITLE } from './homeButton'

const REPO_URL = 'https://github.com/Sagargupta16/ledger-sync'

const PROMISES = [
  { title: 'No bank password, ever', line: 'There is no bank connection to give one to. You bring a file.' },
  { title: 'Excel and CSV stay with you', line: 'They are read in your browser. Only the entries you approve are saved.' },
  { title: 'Your PAN never leaves', line: 'Your tax statement is unlocked on your own device, not on a server.' },
  { title: 'Yours to run', line: 'The code is open under MIT. Host your own copy if you prefer.' },
]

const TICKS = Array.from({ length: 48 }, (_, i) => i * 7.5)

/** A safe's dial that turns once and locks when it comes into view. */
function VaultDial({ show, reduce }: Readonly<{ show: boolean; reduce: boolean }>) {
  return (
    <svg viewBox="0 0 240 240" className="mx-auto w-full max-w-72" aria-hidden="true">
      <circle cx={120} cy={120} r={116} fill="var(--overlay-3)" />
      <motion.g
        initial={reduce ? false : { rotate: -210 }}
        animate={{ rotate: show ? 0 : -210 }}
        transition={{ duration: 1.8, ease: EASING.cinematic }}
        style={{ originX: '120px', originY: '120px', transformBox: 'view-box' }}
      >
        {TICKS.map((angle, i) => (
          <line
            key={angle}
            x1={120}
            x2={120}
            y1={14}
            y2={i % 4 === 0 ? 32 : 24}
            stroke="var(--color-muted-foreground)"
            strokeWidth={i % 4 === 0 ? 3 : 1.5}
            strokeLinecap="round"
            transform={`rotate(${angle} 120 120)`}
          />
        ))}
        <circle cx={120} cy={120} r={76} fill="var(--color-app-blue)" />
        <circle cx={120} cy={58} r={6} fill="var(--ink-bg)" />
      </motion.g>
      <motion.path
        d="M92 122L112 142L150 102"
        fill="none"
        stroke="var(--ink-bg)"
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
        animate={show ? { pathLength: 1, opacity: 1 } : undefined}
        transition={{ delay: reduce ? 0 : 1.3, duration: 0.45, ease: EASING.cinematic }}
      />
    </svg>
  )
}

export function PrivacySection() {
  const reduce = useMotionStore((state) => state.mode === 'reduced')
  const ref = useRef<HTMLDivElement>(null)
  const entered = useInView(ref, { once: true, amount: 0.35 })

  return (
    <section id="privacy" className={HOME_SECTION}>
      <div className={`${HOME_MEASURE} py-14 sm:py-20`}>
        <div
          ref={ref}
          className="ink-surface ledger-panel grid gap-10 rounded-[2rem] p-6 sm:rounded-[2.5rem] sm:p-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:p-16"
        >
          <div>
            <h2 className={HOME_TITLE}>We never ask for your bank login.</h2>
            <ul className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {PROMISES.map((promise) => (
                <li key={promise.title} className="flex gap-3">
                  <Check className="mt-1 size-4.5 shrink-0 text-app-green" aria-hidden="true" />
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{promise.title}</h3>
                    <p className="mt-1 text-pretty text-sm leading-6 text-muted-foreground">{promise.line}</p>
                  </div>
                </li>
              ))}
            </ul>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="ledger-control mt-8 inline-flex min-h-12 items-center gap-2 rounded-full border px-6 text-sm font-semibold text-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              Read the code on GitHub
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
          <div className="order-first lg:order-none">
            <VaultDial show={reduce || entered} reduce={reduce} />
          </div>
        </div>
      </div>
    </section>
  )
}

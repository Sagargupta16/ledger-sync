import { motion } from 'motion/react'
import { CalendarRange, FileSpreadsheet, ListChecks, Wallet } from 'lucide-react'

import { fadeUpItem, staggerContainer } from '@/constants/animations'
import { useMotionStore } from '@/store/motionStore'

import { HOME_MEASURE, HOME_SECTION, HOME_TITLE } from './homeButton'

const FILES = ['.xlsx', '.xls', '.csv', '.mmbak']

const REVIEW = [
  { icon: CalendarRange, label: 'Dates', value: '1 Apr to 30 Sep' },
  { icon: Wallet, label: 'Accounts', value: '4' },
  { icon: ListChecks, label: 'Entries', value: '1,284' },
]

const TILES = ['fill-blue col-span-2', 'bg-[var(--overlay-4)]', 'bg-[var(--overlay-4)]', 'fill-amber', 'ink-surface row-span-1']

const STEPS = [
  {
    title: 'Bring your file',
    line: 'Export from your bank sheet or Money Manager and drop it in.',
    picture: (
      <ul className="flex flex-wrap gap-2">
        {FILES.map((file) => (
          <li key={file} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--overlay-3)] px-4 text-sm font-semibold text-foreground">
            <FileSpreadsheet className="size-4 text-app-green" aria-hidden="true" />
            {file}
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: 'Check it first',
    line: 'You see the dates, accounts and entries before anything is saved.',
    picture: (
      <dl className="space-y-3">
        {REVIEW.map((row) => (
          <div key={row.label} className="flex items-center gap-3 text-sm">
            <row.icon className="size-4 text-app-blue" aria-hidden="true" />
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="ml-auto font-semibold tabular-nums text-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
    ),
  },
  {
    title: 'Look at the picture',
    line: 'Every page fills in at once. Import again any time; repeats are skipped.',
    picture: (
      <div className="grid grid-cols-3 gap-2" aria-hidden="true">
        {TILES.map((tile, i) => (
          <span key={i} className={`h-12 rounded-2xl ${tile}`} />
        ))}
      </div>
    ),
  },
]

export function HowSection() {
  const reduce = useMotionStore((state) => state.mode === 'reduced')

  return (
    <section id="how" className={HOME_SECTION}>
      <div className={`${HOME_MEASURE} py-14 sm:py-20`}>
        <h2 className={HOME_TITLE}>From a file to the full picture.</h2>
        <motion.ol
          className="mt-8 grid gap-tile md:grid-cols-3"
          variants={staggerContainer}
          initial={reduce ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {STEPS.map((step, i) => (
            <motion.li key={step.title} variants={fadeUpItem} className="ledger-panel flex flex-col p-5 sm:p-6">
              <span className="grid size-10 place-items-center rounded-full bg-foreground text-base font-semibold text-background" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="mt-5 text-xl font-semibold tracking-tight text-foreground">{step.title}</h3>
              <p className="mt-2 text-pretty text-sm leading-6 text-muted-foreground">{step.line}</p>
              <div className="mt-auto pt-6">{step.picture}</div>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </section>
  )
}

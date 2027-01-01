import { LayoutGrid, Rows3 } from 'lucide-react'
import { motion } from 'motion/react'

import { SPRING } from '@/constants/animations'
import { cn } from '@/lib/cn'

import type { DashboardView } from './useDashboardView'

const OPTIONS = [
  { view: 'tiles', label: 'Tiles', icon: LayoutGrid },
  { view: 'full', label: 'Full', icon: Rows3 },
] as const

export default function DashboardViewSwitch({ view, onChange }: Readonly<{
  view: DashboardView
  onChange: (view: DashboardView) => void
}>) {
  return (
    <fieldset className="ledger-control flex rounded-full border p-1">
      <legend className="sr-only">Dashboard view</legend>
      {OPTIONS.map(({ view: option, label, icon: Icon }) => {
        const active = view === option
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className={cn(
              'relative inline-flex min-h-11 items-center rounded-full px-3.5 sm:gap-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-8',
              active ? 'text-background' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active && (
              <motion.span layoutId="dashboard-view-pill" className="absolute inset-0 rounded-full bg-foreground" transition={SPRING.activePill} />
            )}
            <Icon className="relative size-3.5" aria-hidden="true" />
            <span className="relative"><span className="sr-only sm:not-sr-only">{label}</span></span>
          </button>
        )
      })}
    </fieldset>
  )
}

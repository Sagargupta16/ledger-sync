import type { ReactNode } from 'react'

import { motion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'

import { SPRING } from '@/constants/animations'

import { railButtonClass, railLabel } from './railButton'

/** The icon, the light disc that slides to the active one, and an alert count. */
export function RailIcon({ icon: Icon, active, badge = 0 }: Readonly<{
  icon: LucideIcon
  active: boolean
  badge?: number
}>) {
  return (
    <>
      {active && (
        <motion.span
          layoutId="rail-active-disc"
          className="absolute inset-0 rounded-full bg-foreground"
          transition={SPRING.activePill}
          aria-hidden
        />
      )}
      <Icon
        className="relative size-[18px] transition-transform duration-200 ease-[var(--ease-cinematic)] group-hover/rail:scale-115"
        aria-hidden="true"
      />
      {badge > 0 && (
        <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-app-red px-1 text-center text-[10px] font-semibold leading-4 text-[var(--ink-bg)] tabular-nums">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </>
  )
}

/** The name of an icon-only control, sliding out beside it on hover and keyboard focus. */
export function RailTip({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <span
      aria-hidden="true"
      className="ink-surface pointer-events-none absolute left-full ml-3 -translate-x-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium opacity-0 transition-[opacity,translate] duration-150 ease-[var(--ease-cinematic)] group-hover/rail:translate-x-0 group-hover/rail:opacity-100 group-focus-visible/rail:translate-x-0 group-focus-visible/rail:opacity-100"
    >
      {children}
    </span>
  )
}

export default function RailItem({ to, icon, label, badge }: Readonly<{
  to: string
  icon: LucideIcon
  label: string
  badge?: number
}>) {
  return (
    <NavLink to={to} end aria-label={railLabel(label, badge)} className={({ isActive }) => railButtonClass(isActive)}>
      {({ isActive }) => (
        <>
          <RailIcon icon={icon} active={isActive} badge={badge} />
          <RailTip>{label}</RailTip>
        </>
      )}
    </NavLink>
  )
}

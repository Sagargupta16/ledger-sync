import { motion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'

import { SPRING } from '@/constants/animations'
import { cn } from '@/lib/cn'

interface SidebarItemProps {
  to: string
  icon: LucideIcon
  label: string
  badge?: number
  badgeVariant?: 'default' | 'alert'
  onNavigate?: () => void
  /** Lists on screen together need their own sliding pill. */
  pillId?: string
}

export default function SidebarItem({
  to,
  icon: Icon,
  label,
  badge,
  badgeVariant = 'default',
  onNavigate,
  pillId = 'sidebar-active-pill',
}: Readonly<SidebarItemProps>) {
  return (
    <NavLink
      to={to}
      end
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'relative flex min-h-11 items-center gap-2.5 rounded-full px-3 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-8',
          isActive
            ? 'font-medium text-[var(--ink-bg)]'
            : 'text-muted-foreground hover:bg-[var(--overlay-3)] hover:text-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* Active pill slides between items (shared layoutId) instead of
              snapping -- same pattern the mobile tab bar already uses. */}
          {isActive && (
            <motion.span
              layoutId={pillId}
              className="absolute inset-0 rounded-full bg-foreground"
              transition={SPRING.activePill}
              aria-hidden
            />
          )}
          <Icon
            className={cn('relative size-4 shrink-0', !isActive && 'text-text-tertiary')}
            aria-hidden="true"
          />
          <span className="relative flex-1 truncate">{label}</span>
          {badge !== undefined && badge > 0 && (
            <span
              className={cn(
                'min-w-5 shrink-0 rounded-full px-1.5 py-0.5 text-center text-[10px] font-semibold tabular-nums',
                'relative',
                badgeVariant === 'alert' ? 'bg-app-red text-[var(--ink-bg)]' : 'bg-app-green text-[var(--ink-bg)]',
              )}
            >
              {badge > 99 ? '99+' : badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

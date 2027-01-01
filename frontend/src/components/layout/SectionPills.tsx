import { motion } from 'motion/react'
import { NavLink } from 'react-router'

import { SPRING } from '@/constants/animations'
import { cn } from '@/lib/cn'

import { ALERT_BADGE_ROUTES } from './Sidebar/navConfig'
import { useNavBadges } from './Sidebar/useNavBadges'
import type { useSiblingPages } from './useSiblingPages'

/** One click between the pages of a group: the floating strip above every page on desktop. */
export default function SectionPills({ section, className }: Readonly<{
  section: NonNullable<ReturnType<typeof useSiblingPages>>
  /** The surface the strip floats on, shared with the actions beside it. */
  className: string
}>) {
  const badges = useNavBadges()
  return (
    <nav aria-label={`${section.title} pages`} className={cn('hidden min-w-0 overflow-hidden lg:block', className)}>
      <div className="scrollbar-none scroll-fade-x flex items-center gap-0.5 overflow-x-auto rounded-full">
        {section.items.map(({ path, label, icon: Icon }) => {
          const badge = ALERT_BADGE_ROUTES.has(path) ? badges[path] : undefined
          return (
            <NavLink
              key={path}
              to={path}
              end
              // Keeps the open page's pill in view when the row is wider than the strip.
              ref={(node) => { if (node?.getAttribute('aria-current')) node.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-11 shrink-0 scroll-mx-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-9',
                  isActive ? 'text-background' : 'text-muted-foreground hover:bg-[var(--overlay-3)] hover:text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span layoutId="section-pill" className="pill-thumb" transition={SPRING.activePill} aria-hidden />
                  )}
                  <Icon className={cn('relative size-3.5 shrink-0', !isActive && 'hidden min-[90rem]:block')} aria-hidden="true" />
                  <span className="relative whitespace-nowrap">{label}</span>
                  {badge ? (
                    <span className={cn('relative rounded-full px-1.5 text-[11px] leading-4 tabular-nums', isActive ? 'bg-app-red text-destructive-foreground' : 'bg-app-red/15 text-app-red')}>
                      {badge > 99 ? '99+' : badge}
                      <span className="sr-only"> need attention</span>
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

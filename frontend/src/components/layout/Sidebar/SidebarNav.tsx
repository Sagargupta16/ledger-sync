import { useEffect, useRef } from 'react'

import { useLocation } from 'react-router'

import { ALERT_BADGE_ROUTES, alertCount, dashboardItem, transactionsItem, type NavSection } from './navConfig'
import SidebarItem from './SidebarItem'
import SidebarSection from './SidebarSection'

/** Every page by name, in groups that fold. */
export default function SidebarNav({ sections, badgeCounts, onNavigate }: Readonly<{
  sections: readonly NavSection[]
  badgeCounts: Record<string, number>
  onNavigate: () => void
}>) {
  const { pathname } = useLocation()
  const navRef = useRef<HTMLElement>(null)
  // A page opened from search can sit below the fold of a short window.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: 'nearest' })
  }, [pathname])

  return (
    <nav ref={navRef} aria-label="Main navigation" className="sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto py-2.5 pl-2.5">
      <div className="space-y-0.5">
        {[dashboardItem, transactionsItem].map((item) => (
          <SidebarItem key={item.path} to={item.path} icon={item.icon} label={item.label} onNavigate={onNavigate} />
        ))}
      </div>
      {sections.map(({ title, items }) => (
        <SidebarSection
          key={title}
          title={title}
          active={items.some((item) => item.path === pathname)}
          badge={alertCount(items, badgeCounts)}
        >
          {items.map((item) => (
            <SidebarItem
              key={item.path}
              to={item.path}
              icon={item.icon}
              label={item.label}
              badge={badgeCounts[item.path]}
              badgeVariant={ALERT_BADGE_ROUTES.has(item.path) ? 'alert' : 'default'}
              onNavigate={onNavigate}
            />
          ))}
        </SidebarSection>
      ))}
    </nav>
  )
}

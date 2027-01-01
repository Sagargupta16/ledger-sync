import { useState } from 'react'

import { PanelLeftOpen } from 'lucide-react'
import { motion } from 'motion/react'
import { useLocation } from 'react-router'

import { DURATION, EASING } from '@/constants/animations'
import { useMotionStore } from '@/store/motionStore'

import { ALERT_BADGE_ROUTES, dashboardItem, transactionsItem, utilityItems, type NavSection } from './navConfig'
import RailAccount, { type RailAccountInfo } from './RailAccount'
import RailFlyout from './RailFlyout'
import RailItem, { RailIcon, RailTip } from './RailItem'
import { railButtonClass, railLabel } from './railButton'
import SidebarItem from './SidebarItem'
import ThemeToggle from './ThemeToggle'

const ACCOUNT = 'account'

function Divider() {
  return <span className="my-1 h-px w-5 bg-[var(--hairline-4)]" aria-hidden="true" />
}

/** Desktop navigation as a floating pill: one icon per group, its pages in a panel beside it. */
export default function NavRail({ sections, badgeCounts, account, onExpand }: Readonly<{
  sections: readonly NavSection[]
  badgeCounts: Record<string, number>
  account: RailAccountInfo
  /** Swap to the full sidebar with names. */
  onExpand: () => void
}>) {
  const { pathname } = useLocation()
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const [open, setOpen] = useState<string | null>(null)
  // A panel belongs to the page it was opened on; following a link closes it.
  const [openedAt, setOpenedAt] = useState(pathname)
  if (openedAt !== pathname) {
    setOpenedAt(pathname)
    setOpen(null)
  }
  // Leaving one group must not close the one the pointer has just entered.
  const change = (id: string) => (next: boolean) =>
    setOpen((current) => {
      if (next) return id
      return current === id ? null : current
    })

  return (
    <div className="relative z-30 hidden shrink-0 items-center pl-3 lg:flex">
      <motion.nav
        aria-label="Main navigation"
        initial={reduced ? false : { opacity: 0, x: -28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: reduced ? 0 : DURATION.slow, ease: EASING.cinematic }}
        className="ink-surface flex flex-col items-center gap-0.5 rounded-full border px-1.5 py-2 shadow-[var(--glass-shadow-ultra)]"
      >
        <RailItem to={dashboardItem.path} icon={dashboardItem.icon} label={dashboardItem.label} />
        <RailItem to={transactionsItem.path} icon={transactionsItem.icon} label={transactionsItem.label} />
        <Divider />
        {sections.map(({ title, icon, items }) => {
          const badge = items.reduce(
            (sum, item) => sum + (ALERT_BADGE_ROUTES.has(item.path) ? badgeCounts[item.path] ?? 0 : 0), 0,
          )
          if (items.length === 1) {
            return <RailItem key={title} to={items[0].path} icon={icon} label={items[0].label} badge={badge} />
          }
          const active = items.some((item) => item.path === pathname)
          return (
            <RailFlyout
              key={title}
              label={railLabel(title, badge)}
              active={active}
              open={open === title}
              onOpenChange={change(title)}
              button={<RailIcon icon={icon} active={active} badge={badge} />}
            >
              <p className="px-2.5 pb-1.5 pt-1 text-xs font-medium text-text-tertiary">{title}</p>
              <div className="space-y-0.5">
                {items.map((item) => (
                  <SidebarItem
                    key={item.path}
                    to={item.path}
                    icon={item.icon}
                    label={item.label}
                    badge={badgeCounts[item.path]}
                    badgeVariant={ALERT_BADGE_ROUTES.has(item.path) ? 'alert' : 'default'}
                    pillId="rail-panel-pill"
                  />
                ))}
              </div>
            </RailFlyout>
          )
        })}
        <Divider />
        {utilityItems.map((item) => (
          <RailItem key={item.path} to={item.path} icon={item.icon} label={item.label} />
        ))}
        <ThemeToggle className="size-11 rounded-full lg:pointer-fine:size-10" />
        <button type="button" aria-label="Show sidebar with names" onClick={onExpand} className={railButtonClass(false)}>
          <RailIcon icon={PanelLeftOpen} active={false} />
          <RailTip>Show names</RailTip>
        </button>
        <RailFlyout
          label="Account"
          align="end"
          open={open === ACCOUNT}
          onOpenChange={change(ACCOUNT)}
          button={(
            <span className="flex size-8 items-center justify-center rounded-full bg-foreground text-[10px] font-semibold text-[var(--ink-bg)]">
              {account.initials}
            </span>
          )}
        >
          <RailAccount account={account} />
        </RailFlyout>
      </motion.nav>
    </div>
  )
}

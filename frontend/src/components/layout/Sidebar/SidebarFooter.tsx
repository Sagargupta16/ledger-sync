import { ChevronRight, LogOut } from 'lucide-react'
import { NavLink } from 'react-router'

import { Button } from '@/components/ui'
import { cn } from '@/lib/cn'

import CurrencySwitcher from './CurrencySwitcher'
import MotionToggle from './MotionToggle'
import { utilityItems } from './navConfig'
import type { RailAccountInfo } from './RailAccount'
import ThemeToggle from './ThemeToggle'

/** Under the page list: the device settings, Upload and Settings, and the account. */
export default function SidebarFooter({ account, profileOpen, onNavigate }: Readonly<{
  account: RailAccountInfo
  profileOpen: boolean
  onNavigate: () => void
}>) {
  const { isDemo } = account
  const exitLabel = isDemo ? 'Exit demo' : 'Sign out'
  return (
    <div className="border-t border-[var(--hairline-2)] p-2.5">
      <div className="flex items-center gap-1">
        {utilityItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            title={item.label}
            className={({ isActive }) => cn(
              'flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-medium transition-colors duration-150 lg:pointer-fine:min-h-9',
              isActive
                ? 'bg-foreground text-[var(--ink-bg)]'
                : 'text-muted-foreground hover:bg-[var(--overlay-3)] hover:text-foreground',
            )}
          >
            <item.icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label.replace(' & Sync', '')}</span>
          </NavLink>
        ))}
      </div>
      <div className="mt-1 flex items-center gap-1">
        <CurrencySwitcher />
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <MotionToggle />
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1">
        <button
          type="button"
          aria-label={isDemo ? 'Demo profile' : 'Open profile and account'}
          aria-haspopup={isDemo ? undefined : 'dialog'}
          aria-expanded={isDemo ? undefined : profileOpen}
          aria-controls={isDemo ? undefined : 'profile-account-dialog'}
          disabled={isDemo}
          onClick={account.onOpenProfile}
          className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full p-1.5 text-left transition-colors duration-150 enabled:hover:bg-[var(--overlay-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-[10px] font-semibold text-[var(--ink-bg)]">
            {account.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-foreground">{account.name}</span>
            <span className="block truncate text-[11px] text-text-tertiary">{account.email}</span>
          </span>
          {!isDemo && <ChevronRight className="size-3.5 shrink-0 text-text-tertiary" aria-hidden="true" />}
        </button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={account.onSignOut}
          disabled={account.signingOut}
          className="size-11 shrink-0 rounded-full p-0 text-text-tertiary hover:bg-app-red/10 hover:text-app-red lg:size-9 lg:min-h-9 lg:min-w-9"
          title={exitLabel}
          aria-label={exitLabel}
        >
          <LogOut className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

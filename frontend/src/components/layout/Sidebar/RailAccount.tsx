import { ChevronRight, LogOut } from 'lucide-react'

import CurrencySwitcher from './CurrencySwitcher'
import MotionToggle from './MotionToggle'

export interface RailAccountInfo {
  name: string
  email: string
  initials: string
  isDemo: boolean
  signingOut: boolean
  onOpenProfile: () => void
  onSignOut: () => void
}

const ROW = 'flex min-h-11 w-full items-center gap-2.5 rounded-2xl px-3 text-left text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]'

/** The avatar's panel: who is signed in, the two device settings, and the way out. */
export default function RailAccount({ account }: Readonly<{ account: RailAccountInfo }>) {
  return (
    <>
      <button
        type="button"
        aria-haspopup={account.isDemo ? undefined : 'dialog'}
        disabled={account.isDemo}
        onClick={account.onOpenProfile}
        className={`${ROW} py-2 enabled:hover:bg-[var(--overlay-3)]`}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{account.name}</span>
          <span className="block truncate text-[11px] text-text-tertiary">{account.email}</span>
        </span>
        {!account.isDemo && <ChevronRight className="size-3.5 shrink-0 text-text-tertiary" aria-hidden="true" />}
      </button>
      <div className="flex items-center justify-between gap-2 px-3 py-1.5">
        <CurrencySwitcher />
        <MotionToggle />
      </div>
      <button
        type="button"
        onClick={account.onSignOut}
        disabled={account.signingOut}
        className={`${ROW} text-text-tertiary hover:bg-app-red/10 hover:text-app-red disabled:opacity-50`}
      >
        <LogOut className="size-4 shrink-0" aria-hidden="true" />
        {account.isDemo ? 'Exit demo' : 'Sign out'}
      </button>
    </>
  )
}

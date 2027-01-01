import { ArrowRight, Landmark } from 'lucide-react'
import { Link } from 'react-router'

import ThemeToggle from '@/components/layout/Sidebar/ThemeToggle'
import { ROUTES } from '@/constants'

import { HOME_MEASURE } from './homeButton'

const LINKS = [
  { href: '#ask', label: 'Ask' },
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#privacy', label: 'Privacy' },
  { href: '#questions', label: 'Questions' },
]

const ACTION =
  'inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-[var(--ink-bg)] transition-opacity hover:text-[var(--ink-bg)] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]'

interface HomeHeaderProps {
  readonly isAuthenticated: boolean
  readonly onSignIn: () => void
}

/** A floating dark bar, the landing page's twin of the workspace rail. */
export function HomeHeader({ isAuthenticated, onSignIn }: HomeHeaderProps) {
  return (
    <header className="sticky top-0 z-40 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]">
      <div className={HOME_MEASURE}>
        <div className="ink-surface flex min-h-14 items-center justify-between gap-3 rounded-full border py-1.5 pl-2 pr-1.5">
          <Link
            to="/"
            className="flex min-h-11 items-center gap-2.5 rounded-full pr-3 text-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
              <Landmark className="size-4.5" aria-hidden="true" />
            </span>
            <span className="whitespace-nowrap text-sm font-semibold">Ledger Sync</span>
          </Link>

          <nav aria-label="On this page" className="hidden items-center lg:flex">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-[var(--overlay-4)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <ThemeToggle className="rounded-full hover:bg-[var(--overlay-4)] hover:text-foreground" />
            {isAuthenticated ? (
              <Link to={ROUTES.DASHBOARD} className={ACTION}>
                Open <span className="hidden sm:inline">workspace</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : (
              <button type="button" onClick={onSignIn} className={ACTION}>
                Sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

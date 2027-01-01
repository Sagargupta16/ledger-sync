import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

import { cn } from '@/lib/cn'

interface HeaderLinkProps {
  readonly to: string
  readonly icon: LucideIcon
  readonly label: string
  readonly title?: string
  /** Hides it on desktop, where the strip at the top already links to this page. */
  readonly phoneOnly?: boolean
}

/** The link to a related page that sits in a page header's action slot. */
export default function HeaderLink({ to, icon: Icon, label, title, phoneOnly = false }: HeaderLinkProps) {
  return (
    <Link
      to={to}
      title={title}
      className={cn('ledger-control inline-flex min-h-11 items-center justify-center gap-2 self-start whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-9', phoneOnly && 'lg:hidden')}
    >
      <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  )
}

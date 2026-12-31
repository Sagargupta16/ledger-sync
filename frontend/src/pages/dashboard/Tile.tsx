import type { ReactNode } from 'react'

import { ArrowUpRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'

import LoadingSkeleton, { SkeletonStatus } from '@/components/shared/LoadingSkeleton'
import { Button } from '@/components/ui'
import { DURATION, EASING } from '@/constants/animations'
import { cn } from '@/lib/cn'
import type { PageStatus } from '@/lib/queryStatus'
import { useMotionStore } from '@/store/motionStore'

interface TileProps {
  readonly title: string
  /** The page that holds the detail; the title is its link. */
  readonly to: string
  /** The dates the figure covers, when the title does not already say. */
  readonly period?: string
  /** Place in the grid, for the staggered entrance. */
  readonly index: number
  readonly className?: string
  /** The tile's own reads. Omitted when the page above has already loaded them. */
  readonly status?: PageStatus
  /** The page is loading another period and this tile still shows the last one. */
  readonly settling?: boolean
  readonly children: ReactNode
}

function TileError({ title, onRetry }: Readonly<{ title: string; onRetry: () => void }>) {
  return (
    <div role="alert" className="flex flex-1 flex-col items-start justify-center gap-2">
      <p className="text-xs leading-5 text-muted-foreground">{title} could not be loaded.</p>
      <Button type="button" variant="secondary" size="sm" onClick={onRetry}>Retry</Button>
    </div>
  )
}

/** The figures stayed, but the last refresh failed; see `RefreshFailedNotice` for whole pages. */
function TileStale({ onRetry }: Readonly<{ onRetry: () => void }>) {
  return (
    <div role="alert" className="mt-3 flex items-center justify-between gap-2">
      <p className="text-xs leading-5 text-app-orange">Not refreshed</p>
      <Button type="button" variant="secondary" size="sm" onClick={onRetry}>Retry</Button>
    </div>
  )
}

/** One picture tile: a quiet linked label, then the picture. */
export default function Tile({
  title, to, period, index, className, status, settling = false, children,
}: TileProps) {
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  let body = children
  if (status?.kind === 'error') body = <TileError title={title} onRetry={status.retry} />
  else if (status?.kind === 'loading') {
    body = (
      <SkeletonStatus className="flex-1" label={`Loading ${title}`}>
        <div className="skeleton-group space-y-3">
          <LoadingSkeleton className="h-7 w-28" />
          <LoadingSkeleton className="h-14 w-full" />
        </div>
      </SkeletonStatus>
    )
  }

  return (
    <motion.section
      aria-label={title}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { duration: DURATION.default, ease: EASING.cinematic, delay: index * 0.05 }}
      className={cn('ledger-panel flex min-w-0 flex-col px-4 pb-4 pt-1.5', className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <Link
          to={to}
          className="group inline-flex min-h-11 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-8"
        >
          {title}
          <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
        {period && <span className="pb-1 text-xs text-text-tertiary">{period}</span>}
      </div>
      <div
        aria-busy={settling || undefined}
        className={cn('flex min-w-0 flex-1 flex-col transition-opacity duration-200', settling && 'opacity-60')}
      >
        {body}
      </div>
      {status?.kind === 'ready' && status.refreshFailed && <TileStale onRetry={status.retry} />}
    </motion.section>
  )
}

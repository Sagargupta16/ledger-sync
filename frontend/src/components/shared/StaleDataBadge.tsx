import { Info } from 'lucide-react'

interface StaleDataBadgeProps {
  /** Whether the consumer is currently rendering compiled-in fallback data. */
  readonly isFallback: boolean
  /** Why, in one sentence; shown beside the pill. */
  readonly reason: string
}

/**
 * Tiny inline pill, with its reason beside it, that lights up when a hook falls back to compiled-in
 * defaults (network failure, server stale, etc.). Renders nothing in the
 * common case so callsites can spread it freely.
 *
 * Uses the warning semantic colour so it stands out without screaming
 * "error" -- fallback data is correct, just not freshest possible.
 */
export function StaleDataBadge({ isFallback, reason }: StaleDataBadgeProps) {
  if (!isFallback) return null
  return (
    <output className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-overline font-medium bg-warning/10 text-warning border border-warning/20">
        <Info className="w-3 h-3" aria-hidden />
        Built-in rates
      </span>
      {reason}
    </output>
  )
}

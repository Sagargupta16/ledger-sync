import { Sparkles } from 'lucide-react'

import { Button } from '@/components/ui'
import { aiUnavailableReason, isAiReady, useAiAvailability } from '@/hooks/api/useAiAvailability'
import { cn } from '@/lib/cn'
import { useAuthStore } from '@/store/authStore'
import { useDemoStore } from '@/store/demoStore'

/** Opens the assistant. `iconOnly` is the sidebar's round version. */
export default function AskAiButton({ iconOnly = false, className }: Readonly<{ iconOnly?: boolean; className?: string }>) {
  const accessToken = useAuthStore((state) => state.accessToken)
  const isDemoMode = useDemoStore((state) => state.isDemoMode)
  const availability = useAiAvailability()
  const isReady = isAiReady(availability)
  const unavailableReason = aiUnavailableReason(availability)
  // A key or model still to choose is set up in Settings, not here, so the
  // button stays hidden; loading shows it disabled, an error retries.
  const isShown = isReady || availability.kind === 'loading' || availability.kind === 'error'
  if (!accessToken || isDemoMode || !isShown) return null

  const open = () => {
    if (availability.kind === 'error') {
      availability.retry()
      return
    }
    if (isReady) document.dispatchEvent(new CustomEvent('open-ai-assistant'))
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={open}
      disabled={availability.kind === 'loading'}
      title={unavailableReason ? `${unavailableReason}${availability.kind === 'error' ? ' (click to retry)' : ''}` : undefined}
      className={cn('rounded-full text-xs', iconOnly ? 'size-9 min-h-9 min-w-9 p-0 text-text-tertiary' : 'px-3.5', className)}
      aria-label={isReady ? 'Open AI Assistant' : `AI Assistant unavailable -- ${unavailableReason ?? 'not ready'}`}
    >
      <Sparkles className={iconOnly ? 'size-4' : 'size-3.5'} aria-hidden="true" />
      {!iconOnly && <span>Ask AI</span>}
    </Button>
  )
}

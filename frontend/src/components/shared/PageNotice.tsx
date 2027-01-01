import type { ReactNode } from 'react'
import { ChevronDown, Info } from 'lucide-react'

import { cn } from '@/lib/cn'

const TONES = {
  warning: { box: 'bg-[color-mix(in_srgb,var(--mark-yellow)_16%,var(--color-card))]', icon: 'text-app-yellow' },
  info: { box: 'bg-[color-mix(in_srgb,var(--mark-blue)_12%,var(--color-card))]', icon: 'text-app-blue' },
} as const

interface PageNoticeProps {
  readonly tone: keyof typeof TONES
  /** What is true of this page, in one short line. */
  readonly children: ReactNode
  /** The reasoning, behind a click. */
  readonly detail?: string
}

/** A page caveat as one pill that opens to its explanation. */
export default function PageNotice({ tone, children, detail }: PageNoticeProps) {
  const { box, icon } = TONES[tone]
  const line = (
    <>
      <Info className={cn('size-4 shrink-0', icon)} aria-hidden="true" />
      <span className="min-w-0 text-foreground">{children}</span>
    </>
  )
  if (!detail) {
    return <output className={cn('flex w-fit max-w-full items-center gap-2 rounded-3xl px-3.5 py-2 text-xs leading-5', box)}>{line}</output>
  }
  return (
    <details className={cn('group w-fit max-w-full rounded-3xl text-xs leading-5', box)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-3xl px-3.5 py-2 lg:pointer-fine:min-h-9 [&::-webkit-details-marker]:hidden">
        {line}
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <p className="max-w-3xl pb-3 pl-9.5 pr-4 text-pretty text-muted-foreground">{detail}</p>
    </details>
  )
}

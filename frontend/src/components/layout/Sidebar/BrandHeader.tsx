import { Landmark, PanelLeftClose } from 'lucide-react'

/** `onCollapse` swaps back to the icon rail; the phone drawer has its own close button. */
export default function BrandHeader({ onCollapse }: Readonly<{ onCollapse: () => void }>) {
  return (
    <div className="flex min-h-14 items-center gap-2.5 border-b border-[var(--hairline-2)] pl-16 pr-3 lg:pl-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-[var(--ink-bg)]">
        <Landmark className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-4 text-foreground">
          Ledger Sync
        </p>
        <p className="truncate text-[10px] leading-4 text-text-tertiary">
          Personal finance
        </p>
      </div>
      <button
        type="button"
        aria-label="Show icons only"
        title="Show icons only"
        onClick={onCollapse}
        className="hidden size-9 shrink-0 items-center justify-center rounded-full text-text-tertiary transition-colors hover:bg-[var(--overlay-4)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:flex"
      >
        <PanelLeftClose className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

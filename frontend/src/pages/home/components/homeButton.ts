const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-sm font-semibold transition-[background-color,border-color,transform] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background'

/** The landing page's calls to action. */
export const HOME_BUTTON = {
  primary: `${BASE} bg-primary text-primary-foreground hover:bg-app-blue-vibrant hover:text-primary-foreground`,
  secondary: `${BASE} ledger-control border text-foreground`,
  /** The reverse pair, for a button standing on a filled board. */
  onFill: `${BASE} bg-[var(--fill-ink)] text-[var(--fill-bg)] hover:opacity-90`,
} as const

/** Every section: the same side room, notch insets and measure. */
export const HOME_SECTION =
  'scroll-mt-24 pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]'
export const HOME_MEASURE = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
export const HOME_TITLE =
  'text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-4xl lg:text-5xl'

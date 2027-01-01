import { cn } from '@/lib/cn'

/** One round target on the rail; a link, a group and the theme button all use it. */
export const railButtonClass = (active: boolean) =>
  cn(
    'group/rail relative flex size-11 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:size-10',
    active ? 'text-[var(--ink-bg)]' : 'text-text-tertiary hover:bg-[var(--overlay-4)] hover:text-foreground',
  )

/** `aria-label` hides the count drawn inside the button, so the name carries it. */
export const railLabel = (label: string, badge = 0) => (badge > 0 ? `${label}, ${badge} need attention` : label)

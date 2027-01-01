import { useId, type ReactNode } from 'react'

import { ChevronDown } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

import { DURATION, EASING } from '@/constants/animations'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'
import { useSidebarStore } from '@/store/sidebarStore'

interface SidebarSectionProps {
  title: string
  /** The open page is in this group; a folded group then shows its title lit. */
  active: boolean
  /** Alerts inside the group, shown on its title while it is folded. */
  badge: number
  children: ReactNode
}

/** A group of pages under a title that folds it; the folded groups are remembered. */
export default function SidebarSection({ title, active, badge, children }: Readonly<SidebarSectionProps>) {
  const isOpen = useSidebarStore((state) => !state.closed.includes(title))
  const toggle = useSidebarStore((state) => state.toggleSection)
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  const listId = useId()

  return (
    <div className="mt-2">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => toggle(title)}
        className={cn(
          'group/title flex min-h-11 w-full items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-7',
          active && !isOpen ? 'text-foreground' : 'text-text-tertiary',
        )}
      >
        <span className="flex-1 text-left">{title}</span>
        {!isOpen && badge > 0 && (
          <span className="rounded-full bg-app-red px-1.5 text-[10px] font-semibold leading-4 text-[var(--ink-bg)] tabular-nums">
            {badge > 99 ? '99+' : badge}
            <span className="sr-only"> need attention</span>
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-3.5 transition-[rotate,opacity] duration-200 ease-[var(--ease-cinematic)]',
            isOpen ? 'lg:pointer-fine:opacity-0 lg:group-hover/title:opacity-100 lg:group-focus-visible/title:opacity-100' : '-rotate-90',
          )}
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={listId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : DURATION.quick, ease: EASING.cinematic }}
            className="space-y-0.5 overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

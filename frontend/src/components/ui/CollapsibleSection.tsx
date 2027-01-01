/**
 * CollapsibleSection
 *
 * A reusable collapsible section with premium design system styling,
 * animated expand/collapse via motion, and an optional badge pill.
 */

import { useId, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { DISCLOSURE_TRANSITION } from '@/constants/animations'
import { cn } from '@/lib/cn'

interface CollapsibleSectionProps {
  readonly title: string
  readonly icon: React.ElementType
  readonly defaultExpanded?: boolean
  readonly badge?: string | number
  readonly children: React.ReactNode
}

export default function CollapsibleSection({
  title,
  icon: Icon,
  defaultExpanded = true,
  badge,
  children,
}: CollapsibleSectionProps) {
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded)
  const contentId = useId()

  return (
    <motion.div layout className="ledger-panel relative overflow-hidden">
      {/* Header button */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-controls={contentId}
        className="flex min-h-12 w-full items-center gap-3 px-panel py-3 text-left transition-colors duration-150 hover:bg-[var(--overlay-2)]"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--overlay-3)] text-foreground" aria-hidden="true">
          <Icon className="size-4" />
        </span>
        <span className="text-base font-semibold text-foreground flex-1">{title}</span>
        {badge !== undefined && (
          <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-app-blue/15 text-app-blue">
            {badge}
          </span>
        )}
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-full border border-[var(--hairline-2)] text-muted-foreground transition-transform duration-200',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        >
          <ChevronDown className="size-4" />
        </span>
      </button>

      {/* Collapsible content */}
      <AnimatePresence initial={false} mode="popLayout">
        {expanded && (
          <motion.div
            {...DISCLOSURE_TRANSITION}
            id={contentId}
            className="overflow-hidden"
          >
            <div className="border-t border-[var(--hairline-1)] px-panel py-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

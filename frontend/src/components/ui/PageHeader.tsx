import { memo, useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { Info } from 'lucide-react'
import { motion } from 'motion/react'

import { DURATION, EASING } from '@/constants/animations'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'

interface PageHeaderProps {
  title: string
  /** What the page is for; opens from the info button beside the title. */
  subtitle?: string
  /** A caveat the figures need, such as "Book value, not market prices". Always shown. */
  note?: string
  action?: ReactNode
  /** Keeps the action next to the title, for a page whose toolbar shares the row. */
  actionBeside?: boolean
}

/** The heading that last reported itself; two headers overlap while routes cross-fade. */
let reporter: Element | null = null

/**
 * Tells the top bar whether this heading is on screen (`data-page-title` on
 * `<html>`), so the bar names the page only once the heading has scrolled away.
 */
function useTitleVisibility() {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const heading = ref.current
    if (!heading || typeof IntersectionObserver === 'undefined') return
    const root = document.documentElement
    reporter = heading
    const observer = new IntersectionObserver(([entry]) => {
      if (reporter === heading) root.dataset.pageTitle = entry.isIntersecting ? 'visible' : 'hidden'
    })
    observer.observe(heading)
    return () => {
      observer.disconnect()
      if (reporter !== heading) return
      reporter = null
      delete root.dataset.pageTitle
    }
  }, [])
  return ref
}

const PageHeader = memo(function PageHeader({
  title,
  subtitle,
  note,
  action,
  actionBeside = false,
}: Readonly<PageHeaderProps>) {
  const reduceMotion = useMotionStore((state) => state.mode === 'reduced')
  const headingRef = useTitleVisibility()
  const subtitleId = useId()
  const [open, setOpen] = useState(false)

  return (
    <motion.header
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : DURATION.quick, ease: EASING.cinematic }}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className={cn('flex min-h-11 min-w-0 flex-[1_1_auto] items-center gap-0.5', actionBeside && 'xl:flex-none')}>
          <h1 ref={headingRef} className="min-w-0 text-page-title text-balance text-foreground [overflow-wrap:anywhere]">{title}</h1>
          {subtitle && (
            <button
              type="button"
              aria-label={`About ${title}`}
              aria-expanded={open}
              aria-controls={subtitleId}
              onClick={() => setOpen((shown) => !shown)}
              className={cn(
                'inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                open ? 'text-foreground' : 'text-text-tertiary',
              )}
            >
              <Info className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {action && (
          <div className="flex min-w-0 max-w-full flex-[0_1_auto] flex-wrap items-center gap-2 [&>*]:max-w-full">
            {action}
          </div>
        )}
      </div>
      {note && <p className={cn('text-pretty text-xs leading-5 text-muted-foreground', action && 'mt-1.5 sm:mt-0')}>{note}</p>}
      {subtitle && (
        // Collapsed by height, not unmounted: a screen reader still finds it under the heading.
        <div
          id={subtitleId}
          className={cn('grid transition-[grid-template-rows] duration-200 ease-[var(--ease-cinematic)]', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
        >
          <div className="min-h-0 overflow-hidden">
            <p className="max-w-2xl pt-1.5 text-pretty text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
              {subtitle}
            </p>
          </div>
        </div>
      )}
    </motion.header>
  )
})

export default PageHeader

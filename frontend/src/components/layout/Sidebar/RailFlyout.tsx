import { useId, useRef, type ReactNode } from 'react'

import { AnimatePresence, motion } from 'motion/react'

import { useDismissable } from '@/hooks/useDismissable'
import { cn } from '@/lib/cn'
import { useMotionStore } from '@/store/motionStore'

import { railButtonClass } from './railButton'

const SPRING_OPEN = { type: 'spring', stiffness: 420, damping: 32 } as const

interface RailFlyoutProps {
  readonly label: string
  /** What the round button shows. */
  readonly button: ReactNode
  readonly active?: boolean
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  /** `end` keeps the panel of the last button inside the window. */
  readonly align?: 'center' | 'end'
  readonly children: ReactNode
}

/**
 * A rail button whose panel opens beside it: on mouse hover, or on click, tap
 * and Enter. It closes when the pointer or the focus leaves, on Escape and on a
 * click elsewhere. The panel's wrapper touches the button, so the pointer never
 * crosses a gap on its way in.
 */
export default function RailFlyout({
  label, button, active = false, open, onOpenChange, align = 'center', children,
}: RailFlyoutProps) {
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const reduced = useMotionStore((state) => state.mode === 'reduced')
  useDismissable(open, ref, () => {
    // Escape from inside the panel hands focus back instead of dropping it.
    if (ref.current?.contains(document.activeElement)) buttonRef.current?.focus()
    onOpenChange(false)
  })

  return (
    <div
      ref={ref}
      role="presentation"
      className="relative"
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') onOpenChange(true) }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') onOpenChange(false) }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) onOpenChange(false)
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        // Hover has opened it by the time a mouse clicks, so only touch and keys toggle.
        onClick={(event) => {
          onOpenChange((event.nativeEvent as PointerEvent).pointerType === 'mouse' || !open)
        }}
        className={railButtonClass(active)}
      >
        {button}
      </button>
      <AnimatePresence>
        {open && (
          <div
            id={panelId}
            className={cn(
              'absolute left-full z-10 pl-3',
              align === 'center' ? 'top-1/2 -translate-y-1/2' : 'bottom-0',
            )}
          >
            <motion.div
              initial={reduced ? false : { opacity: 0, x: -10, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={reduced ? undefined : { opacity: 0, x: -6, scale: 0.97, transition: { duration: 0.1 } }}
              transition={reduced ? { duration: 0 } : SPRING_OPEN}
              className={cn(
                'ink-surface w-60 rounded-3xl border p-2 shadow-[var(--glass-shadow-ultra)]',
                align === 'center' ? 'origin-left' : 'origin-bottom-left',
              )}
            >
              {children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

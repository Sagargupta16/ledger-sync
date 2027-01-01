import { useEffect, useRef, type ReactNode } from 'react'

import { motion } from 'motion/react'

import { Button } from '@/components/ui'
import { DISCLOSURE_TRANSITION } from '@/constants/animations'
import { getActiveLocale } from '@/lib/formatters'

interface FilterSheetProps {
  children: ReactNode
  resultCount?: number
  onClose: () => void
}

/** Filters on a phone: a modal sheet, so the sticky bar never grows over the results. */
export default function FilterSheet({ children, resultCount, onClose }: Readonly<FilterSheetProps>) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    dialog?.showModal()
    return () => {
      dialog?.close()
      // The sheet is already out of the page here, so the browser cannot hand focus back itself.
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [])

  return (
    // Keyboard users close it with Escape (onCancel) or the button at the foot.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <dialog
      ref={ref}
      id="advanced-filters"
      aria-label="Advanced filters"
      // Escape closes the dialog itself; this keeps the Filters button in step.
      onCancel={onClose}
      // The sheet fills the dialog, so a tap that lands on the dialog itself is on the backdrop.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none bg-transparent p-0 backdrop:bg-[var(--modal-backdrop)]"
    >
      <motion.div
        {...DISCLOSURE_TRANSITION}
        layout={false}
        className="flex max-h-[80dvh] flex-col rounded-t-[1.5rem] border border-[var(--hairline-2)] bg-surface-dropdown text-foreground"
      >
        <div className="min-h-0 space-y-tile overflow-y-auto overscroll-contain p-panel">
          <h3 className="text-panel-title">Filters</h3>
          {children}
        </div>
        <div className="border-t border-[var(--hairline-2)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button type="button" onClick={onClose} className="w-full">
            {resultCount === undefined
              ? 'Show results'
              : `Show ${resultCount.toLocaleString(getActiveLocale())} ${resultCount === 1 ? 'result' : 'results'}`}
          </Button>
        </div>
      </motion.div>
    </dialog>
  )
}

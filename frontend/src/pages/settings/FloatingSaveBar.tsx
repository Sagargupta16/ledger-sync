import { useEffect, useState } from 'react'

import { Save } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

import { Button } from '@/components/ui'

interface FloatingSaveBarProps {
  visible: boolean
  status: string
  label: string
  saving: boolean
  disabled: boolean
  describedBy?: string
  onSave: () => void
}

/**
 * Settings sections run several screens deep, so saving must not require
 * scrolling back up. Shows with unsaved changes once the header Save has
 * scrolled away; sits above the phone tab bar. The demo pill moves up from its id.
 */
export default function FloatingSaveBar({
  visible, status, label, saving, disabled, describedBy, onSave,
}: Readonly<FloatingSaveBarProps>) {
  const [headerSaveInView, setHeaderSaveInView] = useState(false)

  useEffect(() => {
    const headerSave = document.getElementById('save-settings')
    if (!headerSave || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setHeaderSaveInView(entry.isIntersecting))
    observer.observe(headerSave)
    return () => observer.disconnect()
  }, [])

  return (
    <AnimatePresence>
      {visible && !headerSaveInView && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-x-0 z-40 flex justify-center px-4 bottom-[calc(var(--dock-space)+0.75rem)] lg:bottom-[calc(env(safe-area-inset-bottom,0px)+1.25rem)]"
        >
          <div className="flex w-full items-center justify-between gap-3 rounded-full border border-[var(--hairline-2)] bg-surface-dropdown py-2 pl-4 pr-2 shadow-sm sm:w-auto">
            <span className="flex items-center gap-1.5 text-sm text-warning-text">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-app-yellow" />
              {status}
            </span>
            <Button
              id="save-settings-floating"
              type="button"
              onClick={onSave}
              disabled={disabled}
              isLoading={saving}
              aria-busy={saving}
              aria-describedby={describedBy}
              icon={<Save className="h-4 w-4" />}
            >
              <span>{label}</span>
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

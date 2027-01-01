import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'

import { Button, Money } from '@/components/ui'

import { formatShortDate } from '../billUtils'
import type { PlacedBill } from '../types'

import BillDetailItem from './BillDetailItem'

interface SelectedDayPanelProps {
  readonly viewYear: number
  readonly viewMonth: number
  readonly selectedDay: number | null
  readonly bills: PlacedBill[]
  readonly onClose: () => void
}

/** The panel opens below the calendar, often past the fold, so bring it into view. */
const reveal = (node: HTMLElement | null) => node?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })

export default function SelectedDayPanel({
  viewYear,
  viewMonth,
  selectedDay,
  bills,
  onClose,
}: SelectedDayPanelProps) {
  const selectedDate =
    selectedDay === null ? '' : formatShortDate(viewYear, viewMonth, selectedDay)

  return (
    <AnimatePresence mode="wait">
      {selectedDay !== null && (
        <motion.section
          key={`detail-${selectedDay}`}
          ref={reveal}
          aria-live="polite"
          aria-label={`Bills for ${selectedDate}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="ledger-panel scroll-mb-4 overflow-hidden p-panel"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-panel-title text-foreground">
              Bills for {selectedDate}
            </h2>
            <div className="flex items-center gap-2">
              {bills.length > 0 && (
                <span className="rounded-full bg-app-blue/15 px-2.5 py-1 text-xs font-medium text-app-blue">
                  {bills.length} bill{bills.length === 1 ? '' : 's'}
                </span>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                aria-label="Close day details"
                icon={<X className="h-4 w-4" />}
                className="p-1.5"
              />
            </div>
          </div>

          {bills.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No bills expected on this day.
            </p>
          ) : (
            <div>
              {bills.map((bill) => (
                <BillDetailItem key={bill.key} bill={bill} />
              ))}
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                <span className="text-sm text-muted-foreground">Due this day</span>
                <Money
                  value={bills.reduce((sum, bill) => (bill.informational ? sum : sum + bill.amount), 0)}
                  className="text-sm font-bold"
                />
              </div>
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  )
}

import { useState } from 'react'

import { Check, ChevronDown, X, type LucideIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

import ProgressBar from '@/components/shared/ProgressBar'
import { Money } from '@/components/ui'
import { DISCLOSURE_TRANSITION } from '@/constants/animations'
import { cn } from '@/lib/cn'
import type { Anomaly } from '@/hooks/api/useAnalyticsV2'
import { formatSkewFactor } from '@/lib/distribution'
import { formatCurrencyCompact, formatDate } from '@/lib/formatters'

import {
  anomalyTypeIcon,
  anomalyTypeLabel,
  DETECTED_AT_OPTIONS,
  severityIcon,
  severityStyle,
} from '../constants'
import { expectedMultiple } from '../expectedMultiple'
import { reviewCopy } from '../typeCopy'
import AnomalyFacts from './AnomalyFacts'
import AnomalyReviewActions from './AnomalyReviewActions'
import AnomalyValueComparison from './AnomalyValueComparison'

/**
 * Renders a resolved icon component.
 *
 * The icon is chosen per anomaly at render time (via the `constants` accessors),
 * and binding that choice to a capitalized local is what `react-hooks/
 * static-components` rejects: React sees a fresh component identity each render
 * and remounts the subtree instead of updating it. Taking the icon as a PROP on
 * a module-level component is the repo's existing answer to this -- `MetricCard`,
 * `EmptyState` and `SidebarItem` declare `icon: LucideIcon`, `SummaryCard` a
 * `ComponentType`, and all destructure it as `icon: Icon`. Here the choice is
 * dynamic rather than caller-supplied, so the indirection lives in this file.
 */
function AnomalyIcon({ icon: Icon, className }: Readonly<{ icon: LucideIcon; className: string }>) {
  return <Icon className={className} />
}

/** `detected_at` is a naive UTC stamp: read it as UTC so the day shown is the viewer's own. */
function detectedOn(value: string): string | Date {
  if (!value.includes('T')) return value
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(value)
  const date = new Date(hasZone ? value : `${value}Z`)
  return Number.isNaN(date.getTime()) ? value : date
}

interface Props {
  anomaly: Anomaly
  /** Right end of every row's bar, in times the expected amount. */
  scaleMax: number
  isExpanded: boolean
  noteText: string
  isReviewPending: boolean
  onToggleNote: (anomalyId: number) => void
  onNoteTextChange: (value: string) => void
  onReview: (anomalyId: number, dismiss: boolean) => void
}

const ICON_BUTTON =
  'inline-flex size-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:opacity-50 lg:pointer-fine:size-9'

/** One line per finding: how serious, what, how far off, and the two decisions. The rest unfolds. */
export default function AnomalyCard({
  anomaly,
  scaleMax,
  isExpanded,
  noteText,
  isReviewPending,
  onToggleNote,
  onNoteTextChange,
  onReview,
}: Readonly<Props>) {
  const [open, setOpen] = useState(false)
  // Accessors, not direct indexing: both fields come off the wire, and an
  // unmapped one used to produce `undefined` in a className (or throw outright on
  // `severity.bg`) instead of degrading to a neutral chip.
  const severity = severityStyle(anomaly.severity)
  const copy = reviewCopy(anomaly.anomaly_type)
  const { actual_value: actual, expected_value: expected } = anomaly
  const multiple = expectedMultiple(anomaly)
  const detailsId = `anomaly-${anomaly.id}-details`

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: anomaly.is_reviewed ? 0.6 : 1, y: 0 }}
      className="px-panel py-2"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 lg:grid-cols-[auto_minmax(0,1fr)_3.5rem_6rem_6rem_auto_auto]">
        <span title={`${anomaly.severity} severity`} className={`inline-flex rounded-lg p-2 ${severity.bg}`}>
          <AnomalyIcon icon={severityIcon(anomaly.severity)} className={`size-4 ${severity.text}`} />
          <span className="sr-only">{anomaly.severity}</span>
        </span>
        <p className={cn('min-w-0 text-sm text-foreground', open ? 'break-words' : 'line-clamp-2 lg:line-clamp-1')}>
          {anomaly.description}
        </p>
        {/* One line under the title on phones, three columns of the row from `lg` up. */}
        <span className="col-start-2 row-start-2 flex items-center gap-2.5 lg:contents">
          <span className="order-2 lg:order-none lg:justify-self-end">
            {multiple !== null && (
              <span className={`block rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${severity.bg} ${severity.text}`}>
                {formatSkewFactor(multiple)}
              </span>
            )}
          </span>
          <span className="order-3 w-16 lg:order-none lg:w-auto">
            {multiple !== null && actual != null && expected != null && (
              <ProgressBar
                value={Math.log(Math.max(1, multiple))}
                max={Math.log(scaleMax)}
                color={severity.iconColor}
                ariaLabel={`${formatCurrencyCompact(actual)} against ${formatCurrencyCompact(expected)} expected`}
              />
            )}
          </span>
          <span className="order-1 lg:order-none lg:text-right">
            {actual != null && <Money value={actual} formatter={formatCurrencyCompact} className="text-sm" />}
          </span>
        </span>
        <span className="col-start-3 row-start-2 flex justify-end lg:col-auto lg:row-auto">
          {anomaly.is_reviewed && (
            <span className="px-2 text-xs text-app-green">{anomaly.is_dismissed ? 'Dismissed' : 'Reviewed'}</span>
          )}
          {/* Opened, the same two decisions stand below in words. */}
          {!anomaly.is_reviewed && !open && (
            <>
              <button
                type="button"
                title={copy.review}
                aria-label={copy.review}
                disabled={isReviewPending}
                onClick={() => onReview(anomaly.id, false)}
                className={`${ICON_BUTTON} text-app-green hover:bg-app-green/15`}
              >
                <Check className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                title={copy.dismiss}
                aria-label={copy.dismiss}
                disabled={isReviewPending}
                onClick={() => onReview(anomaly.id, true)}
                className={`${ICON_BUTTON} text-muted-foreground hover:bg-[var(--overlay-3)] hover:text-foreground`}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </>
          )}
        </span>
        <button
          type="button"
          aria-label="Details"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((shown) => !shown)}
          className={`${ICON_BUTTON} col-start-3 row-start-1 justify-self-end text-text-tertiary hover:text-foreground lg:col-auto lg:row-auto`}
        >
          <ChevronDown className={cn('size-4 transition-transform duration-200', open && 'rotate-180')} aria-hidden="true" />
        </button>
      </div>

      <div id={detailsId}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div {...DISCLOSURE_TRANSITION} layoutDependency={open} className="pb-3 pt-2">
              <p className="flex flex-wrap items-center gap-x-2 text-xs leading-5 text-text-tertiary sm:ml-11">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <AnomalyIcon icon={anomalyTypeIcon(anomaly.anomaly_type)} className="size-3.5" />
                  {anomalyTypeLabel(anomaly.anomaly_type)}
                </span>
                Found {formatDate(detectedOn(anomaly.detected_at), DETECTED_AT_OPTIONS)}
              </p>
              <p className="mt-1 text-xs leading-5 text-text-tertiary sm:ml-11">{copy.explanation}</p>
              <AnomalyFacts anomaly={anomaly} />
              <AnomalyValueComparison anomaly={anomaly} />
              {anomaly.review_notes && (
                <p className="mt-3 text-xs italic text-text-tertiary sm:ml-11">Note: {anomaly.review_notes}</p>
              )}
              {!anomaly.is_reviewed && (
                <AnomalyReviewActions
                  anomaly={anomaly}
                  isExpanded={isExpanded}
                  noteText={noteText}
                  isReviewPending={isReviewPending}
                  onToggleNote={onToggleNote}
                  onNoteTextChange={onNoteTextChange}
                  onReview={onReview}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.li>
  )
}

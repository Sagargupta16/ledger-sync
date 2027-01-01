import { memo, useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui'
import type { Anomaly } from '@/hooks/api/useAnalyticsV2'
import { formatSkewFactor } from '@/lib/distribution'
import { getActiveLocale } from '@/lib/formatters'

import { expectedMultiple, multipleScale } from '../expectedMultiple'
import AnomalyCard from './AnomalyCard'

/**
 * Rows per step: about one desktop screen. A read can return 200 rows, and every
 * row animates its position, so opening one would re-measure them all on a phone.
 */
const STEP = 20

const MemoAnomalyCard = memo(AnomalyCard)

interface Props {
  anomalies: Anomaly[]
  expandedNoteId: number | null
  noteText: string
  isReviewPending: boolean
  onToggleNote: (anomalyId: number) => void
  onNoteTextChange: (value: string) => void
  onReview: (anomalyId: number, dismiss: boolean) => void
}

export default function AnomalyList({
  anomalies,
  expandedNoteId,
  noteText,
  isReviewPending,
  onToggleNote,
  onNoteTextChange,
  onReview,
}: Readonly<Props>) {
  const [visible, setVisible] = useState(STEP)
  const shown = anomalies.slice(0, visible)
  const scaleMax = multipleScale(anomalies)
  const remaining = anomalies.length - shown.length

  // Every keystroke of a note draft re-renders this list. The handlers go through
  // a ref and the draft reaches only the open card, so the other cards keep the
  // same props and skip the render.
  const handlers = useRef({ onToggleNote, onNoteTextChange, onReview })
  useEffect(() => {
    handlers.current = { onToggleNote, onNoteTextChange, onReview }
  })
  const toggleNote = useCallback((id: number) => handlers.current.onToggleNote(id), [])
  const changeNoteText = useCallback((value: string) => handlers.current.onNoteTextChange(value), [])
  const review = useCallback(
    (id: number, dismiss: boolean) => handlers.current.onReview(id, dismiss),
    [],
  )

  return (
    <div className="space-y-3">
      {anomalies.some((anomaly) => expectedMultiple(anomaly) !== null) && (
        <p className="text-xs leading-5 text-muted-foreground">
          The chip is the amount against what was expected. Bars share one log scale, from 1x to {formatSkewFactor(scaleMax)}.
        </p>
      )}
      <ul aria-label="Findings" className="ledger-panel divide-y divide-[var(--hairline-2)]">
        {shown.map((anomaly) => {
          const isExpanded = expandedNoteId === anomaly.id
          return (
            <MemoAnomalyCard
              key={anomaly.id}
              anomaly={anomaly}
              scaleMax={scaleMax}
              isExpanded={isExpanded}
              noteText={isExpanded ? noteText : ''}
              isReviewPending={isReviewPending}
              onToggleNote={toggleNote}
              onNoteTextChange={changeNoteText}
              onReview={review}
            />
          )
        })}
      </ul>
      {remaining > 0 && (
        <div className="flex flex-col items-center gap-1.5 pt-1">
          <Button type="button" variant="secondary" onClick={() => setVisible((n) => n + STEP)}>
            Show {Math.min(STEP, remaining)} more
          </Button>
          <p className="text-xs text-text-tertiary tabular-nums">
            Showing {shown.length.toLocaleString(getActiveLocale())} of {anomalies.length.toLocaleString(getActiveLocale())}
          </p>
        </div>
      )}
    </div>
  )
}

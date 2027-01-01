import { useState } from 'react'

import { AlertTriangle, Settings2 } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import ErrorState from '@/components/shared/ErrorState'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { Button, PageContainer, PageHeader, StickyToolbar } from '@/components/ui'

import AnomalyDetectionPanel from './anomaly-review/components/AnomalyDetectionPanel'
import AnomalyFilters from './anomaly-review/components/AnomalyFilters'
import AnomalyList from './anomaly-review/components/AnomalyList'
import AnomalySummary from './anomaly-review/components/AnomalySummary'
import { useAnomalyReview } from './anomaly-review/useAnomalyReview'

export default function AnomalyReviewPage() {
  const review = useAnomalyReview()
  // Counts presses of "Tune detection"; each one remounts the panel's section open.
  const [tuneRequests, setTuneRequests] = useState(0)
  const tuneDetectionButton = (
    <Button
      variant="secondary"
      className="self-start"
      icon={<Settings2 className="size-4" />}
      onClick={() => setTuneRequests((count) => count + 1)}
    >
      Tune detection
    </Button>
  )

  // The tuning link and detection panel do not depend on the failed queries,
  // so they stay usable on error. One root tree for every state keeps the
  // panel mounted, with its unsaved edits, across loading, error and loaded.
  const { status } = review
  const filtered = Boolean(review.typeFilter || review.severityFilter) && review.summary.total > 0

  return (
    <PageContainer>
      <PageHeader
        title="Anomaly Review"
        subtitle="Review and manage detected financial anomalies"
        action={tuneDetectionButton}
      />

      <AnomalyDetectionPanel openRequests={tuneRequests} />

      {status.kind === 'loading' && <PageSkeleton />}

      {status.kind === 'error' && (
        <ErrorState
          title="Unable to load Anomaly Review"
          message="We couldn't load your anomaly review data. Try again before reviewing financial activity."
          onRetry={status.retry}
          errorType="network"
          variant="card"
        />
      )}

      {status.kind === 'ready' && (
        <>
          {status.refreshFailed && <RefreshFailedNotice onRetry={status.retry} />}
          <AnomalySummary summary={review.summary} />
          {/* Stays above the list it filters and pins once scrolled to. */}
          <StickyToolbar label="Anomaly filters">
            <AnomalyFilters
              byType={review.summary.byType}
              typeFilter={review.typeFilter}
              severityFilter={review.severityFilter}
              includeReviewed={review.includeReviewed}
              onTypeFilterChange={review.setTypeFilter}
              onSeverityFilterChange={review.setSeverityFilter}
              onIncludeReviewedChange={review.setIncludeReviewed}
            />
          </StickyToolbar>

          {review.sortedAnomalies.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title={filtered ? 'No anomalies match these filters' : 'No anomalies detected'}
              description={
                filtered
                  ? 'Clear the type or severity filter to see the other anomalies.'
                  : 'Your financial data looks normal. Anomalies will appear here when unusual patterns are detected.'
              }
            />
          ) : (
            <AnomalyList
              anomalies={review.sortedAnomalies}
              expandedNoteId={review.expandedNoteId}
              noteText={review.noteText}
              isReviewPending={review.isReviewPending}
              onToggleNote={review.toggleNote}
              onNoteTextChange={review.setNoteText}
              onReview={review.handleReview}
            />
          )}
        </>
      )}
    </PageContainer>
  )
}

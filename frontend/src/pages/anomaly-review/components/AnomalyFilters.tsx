import { EMITTED_ANOMALY_SEVERITIES, type AnomalyTypeValue } from '@/services/api/analyticsV2'
import { getActiveLocale } from '@/lib/formatters'

import { anomalyTypeLabel, SEVERITY_LABELS } from '../constants'
import type { AnomalySummaryCounts } from '../types'

/**
 * Only severities a detector writes. `anomalies.py` grades everything `"high"` or
 * `"medium"`, so a `Low` option could only ever select an empty list.
 */
const SEVERITY_OPTIONS = [
  { value: '', label: 'All' },
  ...EMITTED_ANOMALY_SEVERITIES.map((severity) => ({
    value: severity,
    label: SEVERITY_LABELS[severity],
  })),
]

interface Props {
  byType: AnomalySummaryCounts['byType']
  typeFilter: string
  severityFilter: string
  includeReviewed: boolean
  onTypeFilterChange: (value: string) => void
  onSeverityFilterChange: (value: string) => void
  onIncludeReviewedChange: (value: boolean) => void
}

/** Severity, reviewed or not, and one chip per type that has findings (a second press clears it). */
export default function AnomalyFilters({
  byType,
  typeFilter,
  severityFilter,
  includeReviewed,
  onTypeFilterChange,
  onSeverityFilterChange,
  onIncludeReviewedChange,
}: Readonly<Props>) {
  // A type picked from a link stays visible, and clearable, with nothing left in it.
  const types = typeFilter && !byType.some(({ type }) => type === typeFilter)
    ? [...byType, { type: typeFilter as AnomalyTypeValue, count: 0 }]
    : byType

  return (
    <div className="flex flex-wrap items-center gap-2">
      <fieldset className="pill-group flex">
        <legend className="sr-only">Severity</legend>
        {SEVERITY_OPTIONS.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={severityFilter === value}
            onClick={() => onSeverityFilterChange(value)}
            className="pill-option min-h-11 px-3.5 text-sm font-medium lg:pointer-fine:min-h-9"
          >
            {label}
          </button>
        ))}
      </fieldset>
      <button
        type="button"
        aria-pressed={includeReviewed}
        onClick={() => onIncludeReviewedChange(!includeReviewed)}
        className="pill-toggle pill-option min-h-11 px-3.5 text-sm font-medium max-sm:ml-auto lg:pointer-fine:min-h-9"
      >
        Show reviewed
      </button>
      {/* One scrolling row on a phone, so the pinned bar stays two rows tall. */}
      <div
        role="group"
        aria-label="Type"
        className="scrollbar-none flex min-w-0 gap-2 max-sm:-mx-4 max-sm:basis-[calc(100%+2rem)] max-sm:overflow-x-auto max-sm:px-4 sm:flex-wrap"
      >
        {types.map(({ type, count }) => (
          <button
            key={type}
            type="button"
            aria-pressed={typeFilter === type}
            onClick={() => onTypeFilterChange(typeFilter === type ? '' : type)}
            className="pill-toggle pill-option inline-flex min-h-11 shrink-0 items-center gap-2 px-3.5 text-sm font-medium lg:pointer-fine:min-h-9"
          >
            {anomalyTypeLabel(type)}
            <span className="tabular-nums opacity-70">{count.toLocaleString(getActiveLocale())}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

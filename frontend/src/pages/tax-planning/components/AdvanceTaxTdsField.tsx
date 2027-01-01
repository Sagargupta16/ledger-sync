import { useId } from 'react'

import { Button, Input } from '@/components/ui'
import { numberFormat } from '@/lib/intlCache'

/** Whole rupees whatever the display currency: the field takes the INR total from Form 26AS or AIS. */
const formatInrWhole = (value: number): string =>
  numberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 })
    .format(value)

interface Props {
  /** What was typed; null while the field shows the estimate. */
  draft: string | null
  onDraft: (draft: string | null) => void
  invalid: boolean
  estimate: number
  /** Salary plus other TDS saved from an ended year's AIS; null without one. */
  aisTds: number | null
}

/** The planner's TDS and TCS input, with one-tap fills from the saved AIS and the estimate. */
export default function AdvanceTaxTdsField({ draft, onDraft, invalid, estimate, aisTds }: Readonly<Props>) {
  const inputId = useId()
  const helpId = useId()

  return (
    <>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="w-full sm:max-w-xs">
          <Input
            id={inputId}
            label="TDS and TCS for the year (₹)"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={draft ?? String(Math.round(estimate))}
            onChange={(event) => onDraft(event.target.value)}
            error={invalid ? 'Enter an amount of zero or more.' : undefined}
            // Replaces the Input's own error-only description, so the error id is kept here.
            aria-describedby={invalid ? `${inputId}-error ${helpId}` : helpId}
          />
        </div>
        {aisTds !== null && draft !== String(aisTds) && (
          <Button variant="outline" size="sm" onClick={() => onDraft(String(aisTds))}>
            Use your AIS total ({formatInrWhole(aisTds)})
          </Button>
        )}
        {draft !== null && (
          <Button variant="outline" size="sm" onClick={() => onDraft(null)}>
            Use the estimate ({formatInrWhole(estimate)})
          </Button>
        )}
      </div>
      <p id={helpId} className="mt-2 text-xs leading-5 text-muted-foreground">
        Replace the estimate with the total from Form 26AS or AIS, in rupees: salary TDS, TDS on interest or rent,
        and TCS on foreign remittances. A blank field uses the estimate.
        {aisTds !== null && ' Your saved AIS total has no TCS in it, so add any you paid.'}
      </p>
    </>
  )
}

import { useState, type KeyboardEvent } from 'react'
import { Check, X } from 'lucide-react'

import { Button, Input, Select } from '@/components/ui'
import type { RecurringTransaction } from '@/hooks/api/useAnalyticsV2'
import { BASE_CURRENCY } from '@/constants/currencies'

import { DUE_DAY_OPTIONS, FREQUENCY_OPTIONS } from '../constants'

/** The account the backend gives a row added by hand (`MANUAL_ACCOUNT`). */
const MANUAL_ACCOUNT = 'Manual'

export interface RecurringEditPatch {
  pattern_name: string
  frequency: string
  expected_amount?: number
  expected_day?: number
}

export function RecurringEditForm({
  item,
  onSave,
  onCancel,
}: Readonly<{
  item: RecurringTransaction
  onSave: (patch: RecurringEditPatch) => void
  onCancel: () => void
}>) {
  const shownAmount = Math.abs(item.expected_amount)
  const [editName, setEditName] = useState(item.name)
  const [editFreq, setEditFreq] = useState(item.frequency ?? 'monthly')
  const [editAmt, setEditAmt] = useState(String(shownAmount))
  const savedDay = item.expected_day ? String(item.expected_day) : ''
  const [editDay, setEditDay] = useState(savedDay)
  // A detected item takes its day from the ledger, and a refresh re-derives it. One
  // added by hand keeps its own, also once payments in the ledger match it.
  const canSetDay = item.account === MANUAL_ACCOUNT && editFreq === 'monthly'

  const [errors, setErrors] = useState<{ name?: string; amount?: string }>({})
  const cancelOnEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onCancel()
  }

  const saveEdit = () => {
    const amt = Number(editAmt)
    const next = {
      name: editName.trim() ? undefined : 'Name is required',
      amount: Number.isNaN(amt) || amt < 0.005 ? 'Enter a valid amount' : undefined,
    }
    setErrors(next)
    if (next.name || next.amount) return
    // A sent amount becomes the user's own, kept beside the detected one, so
    // resending the shown figure on a rename would pin a copy of it.
    onSave({
      pattern_name: editName.trim(),
      frequency: editFreq,
      ...(amt === shownAmount ? {} : { expected_amount: amt }),
      ...(canSetDay && editDay && editDay !== savedDay ? { expected_day: Number(editDay) } : {}),
    })
  }

  return (
    <div role="group" aria-label={`Edit ${item.name}`} onKeyDown={cancelOnEscape} className="space-y-3 bg-[var(--overlay-2)] p-panel">
      <div className="grid grid-cols-1 gap-tile sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            id={`e-n-${item.id}`}
            label="Name"
            type="text"
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            maxLength={255}
            error={errors.name}
            autoFocus
          />
        </div>
        <Select
          id={`e-f-${item.id}`}
          label="Frequency"
          value={editFreq}
          onChange={(event) => setEditFreq(event.target.value)}
          options={FREQUENCY_OPTIONS}
        />
      </div>
      <div className="grid grid-cols-1 gap-tile sm:grid-cols-3">
        <Input
          id={`e-a-${item.id}`}
          // Amounts are stored in the base currency, whatever the display currency.
          label={`Amount (${BASE_CURRENCY})`}
          type="number"
          min={0}
          step="any"
          value={editAmt}
          onChange={(event) => setEditAmt(event.target.value)}
          error={errors.amount}
        />
        {canSetDay && (
          <Select
            id={`e-d-${item.id}`}
            label="Day of month"
            value={editDay}
            onChange={(event) => setEditDay(event.target.value)}
            options={savedDay ? DUE_DAY_OPTIONS.slice(1) : DUE_DAY_OPTIONS}
          />
        )}
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="primary"
          size="sm"
          icon={<Check className="h-3.5 w-3.5" />}
          onClick={saveEdit}
        >
          Save
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          icon={<X className="h-3.5 w-3.5" />}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </div>
  )
}

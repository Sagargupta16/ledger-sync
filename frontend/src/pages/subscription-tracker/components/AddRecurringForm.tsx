import { useState, type KeyboardEvent, type SubmitEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'

import { Button, Input, Select } from '@/components/ui'
import { DISCLOSURE_TRANSITION } from '@/constants/animations'
import { BASE_CURRENCY } from '@/constants/currencies'

import { DUE_DAY_OPTIONS, FREQUENCY_OPTIONS } from '../constants'
import type { RecurringFormData, Suggestion } from '../types'

export function AddRecurringForm({
  onSave,
  onCancel,
  initial,
  isSaving = false,
}: Readonly<{
  onSave: (data: RecurringFormData) => void
  onCancel: () => void
  initial?: Suggestion
  isSaving?: boolean
}>) {
  const [name, setName] = useState(initial?.name ?? '')
  const [type, setType] = useState<RecurringFormData['type']>(initial?.type ?? 'Expense')
  const [frequency, setFrequency] = useState(initial?.frequency ?? 'monthly')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(initial?.category ?? '')
  const [dueDay, setDueDay] = useState('')

  const [errors, setErrors] = useState<{ name?: string; amount?: string }>({})
  const cancelOnEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onCancel()
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const amt = Number(amount)
    const next = {
      name: name.trim() ? undefined : 'Name is required',
      amount: Number.isNaN(amt) || amt < 0.005 ? 'Enter a valid amount' : undefined,
    }
    setErrors(next)
    if (next.name || next.amount) return
    onSave({
      name: name.trim(),
      type,
      frequency,
      amount: amt,
      category: category.trim() || undefined,
      expected_day: frequency === 'monthly' && dueDay ? Number(dueDay) : undefined,
    })
  }

  return (
    <AnimatePresence mode="popLayout" propagate>
      <motion.div
        {...DISCLOSURE_TRANSITION}
        // Renders only while open, so its open flag is always true.
        layoutDependency
      >
        <form
          onSubmit={handleSubmit}
          onKeyDown={cancelOnEscape}
          aria-label="Add recurring"
          className="ledger-panel space-y-tile border-app-blue/30 p-panel"
        >
          <h2 className="text-sm font-medium text-foreground">Add Recurring Transaction</h2>
          <div className="grid grid-cols-1 gap-tile sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <Input
                id="add-name"
                label="Name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. House Rent"
                error={errors.name}
                maxLength={255}
                autoFocus
              />
            </div>
            <Select
              id="add-type"
              label="Type"
              value={type}
              onChange={(event) => setType(event.target.value as RecurringFormData['type'])}
              options={[
                { value: 'Expense', label: 'Expense' },
                { value: 'Income', label: 'Income' },
              ]}
            />
            <Select
              id="add-freq"
              label="Frequency"
              value={frequency}
              onChange={(event) => setFrequency(event.target.value)}
              options={FREQUENCY_OPTIONS}
            />
            <Input
              id="add-amt"
              label={`Amount (${BASE_CURRENCY})`}
              type="number"
              min={0}
              step="any"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Per cycle"
              error={errors.amount}
            />
            <Input
              id="add-cat"
              label="Category (optional)"
              type="text"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              placeholder="e.g. Housing"
              maxLength={255}
            />
            {frequency === 'monthly' && (
              <Select
                id="add-day"
                label="Day of month (optional)"
                value={dueDay}
                onChange={(event) => setDueDay(event.target.value)}
                options={DUE_DAY_OPTIONS}
              />
            )}
          </div>
          <div className="flex gap-2">
            <Button
              type="submit"
              variant="primary"
              icon={<Check className="h-4 w-4" />}
              isLoading={isSaving}
            >
              Add
            </Button>
            <Button
              type="button"
              variant="ghost"
              icon={<X className="h-4 w-4" />}
              onClick={onCancel}
            >
              Cancel
            </Button>
          </div>
        </form>
      </motion.div>
    </AnimatePresence>
  )
}

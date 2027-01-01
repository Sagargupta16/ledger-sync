import { useState, useMemo, useCallback } from 'react'
import { AnimatePresence } from 'motion/react'
import { Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import EmptyState from '@/components/shared/EmptyState'
import PageErrorState from '@/components/shared/PageErrorState'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { Button, ConfirmDialog, PageContainer, PageHeader } from '@/components/ui'
import { useDemoGuard } from '@/hooks/useDemoGuard'
import { getTodayKey } from '@/lib/dateUtils'
import { getRecurringFreshness, isAcceptedRecurringCommitment, summarizeRecurringCommitments } from '@/lib/recurringCalculations'
import {
  useRecurringTransactions,
  useCreateRecurringTransaction,
  useUpdateRecurringTransaction,
  useDeleteRecurringTransaction,
  type RecurringTransaction,
  type RecurringTransactionPatch,
} from '@/hooks/api/useAnalyticsV2'

import { toMonthlyAmount } from './helpers'
import type { RecurringFormData, Suggestion } from './types'
import { AddRecurringForm } from './components/AddRecurringForm'
import QuickAddSuggestions from './components/QuickAddSuggestions'
import RecurringItemsSection from './components/RecurringItemsSection'
import RecurringListSkeleton from './components/RecurringListSkeleton'
import RecurringSummarySection from './components/RecurringSummarySection'
import UpcomingBills from './components/UpcomingBills'

type RecurringUpdate = Omit<RecurringTransactionPatch, 'id'>

const byMonthlyCostDesc = (a: RecurringTransaction, b: RecurringTransaction) =>
  toMonthlyAmount(b.expected_amount, b.frequency) -
  toMonthlyAmount(a.expected_amount, a.frequency)

export default function SubscriptionTrackerPage() {
  const recurringQuery = useRecurringTransactions({ active_only: false, min_confidence: 0 })
  const { data: items = [], isPending: isLoading, isError, refetch } = recurringQuery
  // A failed refetch keeps the items it had; only a read with nothing blocks.
  const loadFailed = isError && recurringQuery.data === undefined
  const refreshFailed = isError && recurringQuery.data !== undefined
  const createMutation = useCreateRecurringTransaction()
  const updateMutation = useUpdateRecurringTransaction()
  const deleteMutation = useDeleteRecurringTransaction()

  const [showForm, setShowForm] = useState(false)
  const [suggestion, setSuggestion] = useState<Suggestion | undefined>()
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null)
  const asOfDateKey = getTodayKey()

  // Commitments only. The detector also emits `habit` rows -- a lunch bought
  // every week is genuinely periodic but is not a bill, and summing it into
  // "Monthly Expense" would overstate fixed costs.
  //
  // Detected commitments are shown, NOT filtered out. This page used to render
  // only `is_confirmed` rows, so a ledger with dozens of detected bills showed
  // "No recurring transactions yet" -- nothing in the product ever set
  // is_confirmed, so the filter matched nothing by construction.
  const commitments = useMemo(
    () => items.filter((i) => i.pattern_kind !== 'habit'),
    [items],
  )
  const habits = useMemo(() => items.filter((i) => i.pattern_kind === 'habit'), [items])

  const active = useMemo(
    () => commitments.filter((i) => i.is_active && i.is_confirmed).sort(byMonthlyCostDesc),
    [commitments],
  )
  const detected = useMemo(
    () => commitments
      .filter((i) => i.is_active && !i.is_confirmed && getRecurringFreshness(i, asOfDateKey) !== 'needs-review')
      .sort((a, b) =>
        Number(getRecurringFreshness(a, asOfDateKey) === 'unassessed') -
        Number(getRecurringFreshness(b, asOfDateKey) === 'unassessed') ||
        byMonthlyCostDesc(a, b),
      ),
    [commitments, asOfDateKey],
  )
  const needsReview = useMemo(
    () => commitments
      .filter((i) => getRecurringFreshness(i, asOfDateKey) === 'needs-review')
      .sort(byMonthlyCostDesc),
    [commitments, asOfDateKey],
  )
  const inactive = useMemo(() => commitments.filter((i) => !i.is_active), [commitments])

  const summary = useMemo(
    () => summarizeRecurringCommitments(items, asOfDateKey),
    [items, asOfDateKey],
  )

  // Transfers (savings, EPF) are neither income nor a bill, so the headline
  // leaves them out; the card says how much that is, by the headline's own rule.
  const monthlyTransfers = useMemo(
    () => commitments
      .filter((i) => i.type === 'Transfer' && isAcceptedRecurringCommitment(i, asOfDateKey))
      .reduce((sum, i) => sum + toMonthlyAmount(i.expected_amount, i.frequency), 0),
    [commitments, asOfDateKey],
  )

  const { guardDemoAction } = useDemoGuard()

  const handleCreate = useCallback((data: RecurringFormData) => {
    if (guardDemoAction('Creating recurring items')) return
    createMutation.mutate(data, {
      onSuccess: () => { toast.success(`Added ${data.name}`); setShowForm(false); setSuggestion(undefined) },
    })
  }, [createMutation, guardDemoAction])

  const handleUpdate = useCallback((id: number, patch: RecurringUpdate) => {
    if (guardDemoAction('Editing recurring items')) return
    updateMutation.mutate({ id, ...patch }, {
      onSuccess: () => toast.success('Updated'),
    })
  }, [updateMutation, guardDemoAction])

  // Returns the delete's promise so ConfirmDialog stays open and pending until it
  // settles, and shows the failure itself (it rejects, so the dialog reports it).
  const handleDelete = useCallback(async (id: number, name: string) => {
    if (guardDemoAction('Deleting recurring items')) return
    await deleteMutation.mutateAsync(id)
    toast.success(`Removed ${name}`)
  }, [deleteMutation, guardDemoAction])

  const openWithSuggestion = (s: Suggestion) => {
    setSuggestion(s)
    setShowForm(true)
  }

  if (loadFailed) {
    return (
      <PageErrorState
        title="Recurring"
        subtitle="Track your regular income and expenses for projected cash flow"
        message="We could not load your recurring transactions. Your saved items are unchanged."
        onRetry={() => { void refetch() }}
      />
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title="Recurring"
        subtitle="Track your regular income and expenses for projected cash flow"
        action={
          <Button
            type="button"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setSuggestion(undefined)
              setShowForm(true)
            }}
          >
            Add Recurring
          </Button>
        }
      />

      {refreshFailed && <RefreshFailedNotice onRetry={() => { void refetch() }} />}

      <RecurringSummarySection
        isLoading={isLoading}
        summary={summary}
        monthlyTransfers={monthlyTransfers}
      />

      {!isLoading && summary.count > 0 && <UpcomingBills items={items} today={asOfDateKey} />}

      {!showForm && !isLoading && (
        <QuickAddSuggestions
          compact={items.length > 0}
          onSelect={openWithSuggestion}
        />
      )}

      <AnimatePresence>
        {showForm && (
          <AddRecurringForm
            initial={suggestion}
            onSave={handleCreate}
            onCancel={() => {
              setShowForm(false)
              setSuggestion(undefined)
            }}
            isSaving={createMutation.isPending}
          />
        )}
      </AnimatePresence>

      {!isLoading && (
        <>
          <RecurringItemsSection
            title="Confirmed"
            items={active}
            asOfDateKey={asOfDateKey}
            onUpdate={handleUpdate}
            onDelete={(id, name) => setDeleteTarget({ id, name })}
          />
          <RecurringItemsSection
            title="Detected"
            description="Recent detections appear first. Confirm the commitments you recognize."
            items={detected}
            asOfDateKey={asOfDateKey}
            onUpdate={handleUpdate}
            onDelete={(id, name) => setDeleteTarget({ id, name })}
          />
          <RecurringItemsSection
            title="Needs review"
            description="No matching entry for more than two expected intervals plus one week. They stay out of your totals until you confirm the ones you still pay."
            items={needsReview}
            asOfDateKey={asOfDateKey}
            onUpdate={handleUpdate}
            onDelete={(id, name) => setDeleteTarget({ id, name })}
          />
          <RecurringItemsSection
            title="Repeat spending"
            description="These repeat but are not bills, so they stay out of your fixed-cost totals. Mark one as a commitment if it belongs there."
            items={habits}
            asOfDateKey={asOfDateKey}
            muted
            collapsible
            onUpdate={handleUpdate}
            onDelete={(id, name) => setDeleteTarget({ id, name })}
          />
          <RecurringItemsSection
            title="Paused"
            items={inactive}
            asOfDateKey={asOfDateKey}
            muted
            onUpdate={handleUpdate}
            onDelete={(id, name) => setDeleteTarget({ id, name })}
          />
        </>
      )}

      {!isLoading && items.length === 0 && !showForm && (
        <EmptyState
          icon={RefreshCw}
          title="No recurring transactions yet"
          description="Add your regular income and bills to project monthly cash flow, or pick one from Quick Add above."
          actionLabel="Add Recurring"
          onAction={() => {
            setSuggestion(undefined)
            setShowForm(true)
          }}
          variant="card"
        />
      )}

      {isLoading && <RecurringListSkeleton />}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        title="Delete recurring transaction"
        description={`Remove "${deleteTarget?.name ?? ''}"? This stops it from appearing in projected cash flow.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => (deleteTarget ? handleDelete(deleteTarget.id, deleteTarget.name) : undefined)}
      />
    </PageContainer>
  )
}

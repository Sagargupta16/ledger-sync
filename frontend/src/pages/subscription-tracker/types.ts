export interface Suggestion {
  name: string
  type: 'Income' | 'Expense'
  frequency: string
  category: string
}

export interface RecurringFormData {
  name: string
  type: 'Income' | 'Expense'
  frequency: string
  amount: number
  category?: string
  /** Day of the month a monthly item falls due, so it gets a date on the calendar. */
  expected_day?: number
}

export type { RecurringCommitmentSummary as RecurringSummary } from '@/lib/recurringCalculations'

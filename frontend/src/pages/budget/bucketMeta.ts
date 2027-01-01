import { PiggyBank, ShoppingBag, Target, type LucideIcon } from 'lucide-react'

import { colors } from '@/constants/colors'
import type { SpendingBucket } from '@/services/api/analyticsV2'

export interface BucketMeta {
  readonly label: string
  readonly description: string
  readonly icon: LucideIcon
  readonly fill: string
  /** 'cap' = target is a maximum (Needs, Wants). 'floor' = target is a minimum (Savings). */
  readonly kind: 'cap' | 'floor'
}

export const BUCKET_ORDER: readonly SpendingBucket[] = ['needs', 'wants', 'savings']

export const BUCKET_META: Record<SpendingBucket, BucketMeta> = {
  needs: {
    label: 'Needs',
    description: 'Housing, Healthcare, Food, etc.',
    icon: Target,
    fill: colors.app.blue,
    kind: 'cap',
  },
  wants: {
    label: 'Wants',
    description: 'Entertainment, Shopping, etc.',
    icon: ShoppingBag,
    fill: colors.app.orange,
    kind: 'cap',
  },
  savings: {
    label: 'Savings',
    // The caption has to state the definition, because the intuitive reading
    // (income minus expenses) is a DIFFERENT and larger number. Whatever stayed
    // in the bank shows up as Unallocated instead.
    //
    // It also has to state WHICH target the floor is, because the Expense
    // Analysis page shows a Savings card too, on the income-minus-expenses
    // numerator against `savings_goal_percent`. This bucket is scored against
    // `savings_target_percent` (the 50/30/20 leg). Same word, two bars: a
    // reader comparing the two pages needs each card to say which is which.
    description: 'Net moved into investments, vs Spending Rule target',
    icon: PiggyBank,
    fill: colors.app.green,
    kind: 'floor',
  },
}

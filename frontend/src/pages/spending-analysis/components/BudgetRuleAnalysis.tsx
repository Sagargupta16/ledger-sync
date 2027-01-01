import { motion } from 'motion/react'
import { PiggyBank, ShieldCheck, Sparkles } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import SplitBar from '@/components/shared/SplitBar'
import { colors } from '@/constants/colors'
import { SCROLL_FADE_UP } from '@/constants/animations'
import { formatPercent } from '@/lib/formatters'

import type { BudgetRuleMetrics } from '../spendingAnalysisUtils'
import { BudgetRuleCard } from './BudgetRuleCard'

interface SpendingBreakdown {
  essential: number
  discretionary: number
}

interface SpendingChartDatum {
  name: string
  value: number
  /** Resolved slice colour; the hook re-resolves it on a theme toggle. */
  fill: string
}

interface BudgetRuleAnalysisProps {
  readonly needsTarget: number
  readonly wantsTarget: number
  /**
   * Floor for the SAVINGS card, from `savings_goal_percent` -- the
   * income-minus-expenses target. Not `savings_target_percent`, which is the
   * /budgets allocation floor scored against money moved into instruments; see
   * `useSpendingAnalysis` for the two numerators and why they keep separate
   * targets.
   */
  readonly savingsTarget: number
  readonly spendingChartData: SpendingChartDatum[]
  readonly spendingBreakdown: SpendingBreakdown | null
  readonly budgetRuleMetrics: BudgetRuleMetrics | null
  readonly savings: number
}

export default function BudgetRuleAnalysis({
  needsTarget,
  wantsTarget,
  savingsTarget,
  spendingChartData,
  spendingBreakdown,
  budgetRuleMetrics,
  savings,
}: BudgetRuleAnalysisProps) {
  // Savings leave the data once nothing is left over, and the bar then splits
  // spending rather than income, so its name and the note under it say which.
  const basis = savings > 0 ? 'income' : 'spending'
  const total = spendingChartData.reduce((sum, item) => sum + item.value, 0)
  // Parts sum to income minus classified losses, so on the income basis the
  // shares come from the rule's own share of income to keep both in agreement.
  const incomeShares: Record<string, number | undefined> = {
    Needs: budgetRuleMetrics?.essentialPercent,
    Wants: budgetRuleMetrics?.discretionaryPercent,
    Savings: budgetRuleMetrics?.savingsPercent,
  }
  const shareOf = (item: SpendingChartDatum) =>
    formatPercent((basis === 'income' ? incomeShares[item.name] : undefined) ?? (total > 0 ? (item.value / total) * 100 : 0))
  const split = spendingChartData.map((item) => `${item.name} ${shareOf(item)}`).join(', ')

  return (
    <motion.section
      className="ledger-panel p-panel"
      {...SCROLL_FADE_UP}
    >
      {/*
        The heading used to read `{needs}/{wants}/{savings} Budget Rule
        Analysis`. It cannot: the Savings floor now comes from
        `savings_goal_percent` while Needs/Wants come from the 50/30/20 triplet,
        so the three numbers are no longer guaranteed to sum to 100 and printing
        them slash-joined would advertise a rule they do not form. The two caps
        stay in the heading because they ARE two legs of that triplet; the floor
        moves into the caption next to the definition it is applied to.
      */}
      <h2 className="text-panel-title text-foreground">
        Budget Rule Analysis: Needs {needsTarget}% / Wants {wantsTarget}%
      </h2>
      <p className="mb-4 mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        Needs and Wants are capped shares of income. The Savings floor of{' '}
        {savingsTarget}% is your Savings Goal, applied to income left after
        expenses. The Budget Rule page scores a separate target against money
        actually moved into investments, so the two savings figures differ by
        design.
      </p>

      {spendingChartData.length > 0 ? (
        <div className="space-y-4">
          <SplitBar
            height={32}
            parts={spendingChartData.map(({ name, value, fill }) => ({ label: name, value, fill }))}
            ariaLabel={`Your split of ${basis}: ${split}`}
          />
          {basis === 'spending' && (
            <p className="text-xs leading-5 text-muted-foreground">
              {budgetRuleMetrics
                ? 'Nothing was left to save in this period, so the bar splits spending, not income: '
                : 'No income is recorded in this period, so there are no shares of income to score. The bar splits spending: '}
              {split}.
            </p>
          )}
          {budgetRuleMetrics && <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-3">
            <BudgetRuleCard
              title={`Needs (${needsTarget}%)`}
              subtitle="Housing, Healthcare, Food, etc."
              icon={ShieldCheck}
              value={spendingBreakdown?.essential ?? 0}
              percent={budgetRuleMetrics.essentialPercent}
              target={`\u2264${needsTarget}%`}
              targetPercent={needsTarget}
              isOverBudget={budgetRuleMetrics.isOverspendingEssential}
              accentColor={colors.app.blue}
            />
            <BudgetRuleCard
              title={`Wants (${wantsTarget}%)`}
              subtitle="Entertainment, Shopping, etc."
              icon={Sparkles}
              value={spendingBreakdown?.discretionary ?? 0}
              percent={budgetRuleMetrics.discretionaryPercent}
              target={`\u2264${wantsTarget}%`}
              targetPercent={wantsTarget}
              isOverBudget={budgetRuleMetrics.isOverspendingDiscretionary}
              accentColor={colors.app.orange}
            />
            <BudgetRuleCard
              title={`Savings (${savingsTarget}%)`}
              // Names the numerator AND the preference the floor comes from. The
              // /budgets Savings card carries a different number under the same
              // word, so "which target is this" has to be readable on the card
              // rather than inferred from the page it sits on.
              subtitle="Income minus Expenses, vs Savings Goal"
              icon={PiggyBank}
              value={savings}
              percent={budgetRuleMetrics.savingsPercent}
              target={`\u2265${savingsTarget}%`}
              targetPercent={savingsTarget}
              isOverBudget={budgetRuleMetrics.isUnderSaving}
              accentColor={colors.financial.savings}
            />
          </div>}
        </div>
      ) : (
        <EmptyState
          icon={ShieldCheck}
          title="No spending data available"
          description="Configure essential categories in Settings to see your spending analysis."
          actionLabel="Go to Settings"
          actionHref="/settings"
        />
      )}
    </motion.section>
  )
}

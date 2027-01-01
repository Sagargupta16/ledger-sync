/**
 * Expense Categories section - toggle categories as essential or fixed.
 */

import { Tags } from 'lucide-react'
import EmptyState from '@/components/shared/EmptyState'
import { isEssentialExpense } from '@/lib/finance/metricRules'
import type { LocalPrefs, LocalPrefKey } from '../types'
import { Section } from '../sectionPrimitives'
import { normalizeArray } from '../helpers'

const PILL =
  'pill-toggle pill-option min-h-11 px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:opacity-70 lg:pointer-fine:min-h-9'

interface Props {
  index: number
  allExpenseCategories: string[]
  localPrefs: LocalPrefs
  fixedCategories: string[]
  updateLocalPref: <K extends LocalPrefKey>(key: K, value: LocalPrefs[K]) => void
  defaultCollapsed?: boolean
}

export default function ExpenseCategoriesSection({
  index,
  allExpenseCategories,
  localPrefs,
  fixedCategories,
  updateLocalPref,
  defaultCollapsed = true,
}: Readonly<Props>) {
  const toggleEssentialCategory = (cat: string) => {
    const isEssential = localPrefs.essential_categories.includes(cat)
    updateLocalPref(
      'essential_categories',
      isEssential
        ? localPrefs.essential_categories.filter((c) => c !== cat)
        : [...localPrefs.essential_categories, cat],
    )
  }

  const toggleFixedCategory = (cat: string) => {
    const current = normalizeArray(localPrefs.fixed_expense_categories)
    const isFixed = current.includes(cat)
    updateLocalPref(
      'fixed_expense_categories',
      isFixed ? current.filter((c) => c !== cat) : [...current, cat],
    )
  }

  return (
    <Section
      index={index}
      icon={Tags}
      title="Expense Categories"
      description="Toggle categories as essential or fixed monthly expenses"
      defaultCollapsed={defaultCollapsed}
    >
      {allExpenseCategories.length === 0 ? (
        <EmptyState
          variant="compact"
          icon={EmptyState.icons.upload}
          title="No expense categories yet"
          description="Upload your bank statements to see categories you can tag as essential or fixed."
          actionLabel="Upload transactions"
          actionHref="/upload"
        />
      ) : (
        <div className="space-y-2">
          {/* Category grid */}
          <div className="grid grid-cols-1 gap-1 md:grid-cols-2 xl:grid-cols-3">
            {allExpenseCategories.map((cat) => {
              const isEssential = isEssentialExpense(cat, null, localPrefs.essential_categories)
              // A built-in Needs keyword counts whatever the saved list says.
              const isBuiltIn = isEssential && !localPrefs.essential_categories.includes(cat)
              const isFixed = fixedCategories.includes(cat)

              return (
                <div
                  key={cat}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--overlay-2)] transition-colors"
                >
                  <span className="text-sm text-foreground flex-1 truncate">{cat}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      id={`essential-category-${encodeURIComponent(cat)}`}
                      type="button"
                      title={isBuiltIn ? 'Essential by default' : undefined}
                      aria-label={`Mark ${cat} as essential`}
                      aria-pressed={isEssential}
                      disabled={isBuiltIn}
                      onClick={() => toggleEssentialCategory(cat)}
                      className={PILL}
                    >
                      Essential
                    </button>
                    <button
                      id={`fixed-category-${encodeURIComponent(cat)}`}
                      type="button"
                      aria-label={`Mark ${cat} as a fixed monthly expense`}
                      aria-pressed={isFixed}
                      onClick={() => toggleFixedCategory(cat)}
                      className={PILL}
                    >
                      Fixed
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Summary */}
          <div className="flex flex-wrap gap-4 pt-2 text-xs text-muted-foreground">
            <span>
              {allExpenseCategories.filter((cat) => isEssentialExpense(cat, null, localPrefs.essential_categories)).length} essential
            </span>
            <span>{fixedCategories.length} fixed</span>
          </div>
        </div>
      )}
    </Section>
  )
}

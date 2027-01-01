import { SEMANTIC_COLORS } from '@/constants/chartColors'
import { addMonthsToMonthKey, getCurrentMonth } from '@/lib/dateUtils'

interface CategoryData {
  name: string
  total: number
  percent: number
  color: string
  /** Last 12 completed months' total spending in this category, oldest -> newest. */
  monthlyHistory: number[]
  subcategories: { name: string; amount: number; percent: number }[]
}

/**
 * The last 12 completed calendar-month keys (YYYY-MM), oldest first, ending in
 * the previous month: the month in progress would read as a collapse on the
 * sparkline and drag the average down. Built from LOCAL date components so the keys match
 * ``tx.date.substring(0, 7)`` for the viewer's timezone -- the same window the
 * backend ``/category-monthly-history`` endpoint buckets into.
 */
export function trailingMonthKeys(count = 12): string[] {
  const currentMonth = getCurrentMonth()
  const keys: string[] = []
  for (let i = count - 1; i >= 0; i--) keys.push(addMonthsToMonthKey(currentMonth, -i - 1))
  return keys
}

/**
 * Average spend per active month for a category, derived from its trailing
 * 12-month series. Divides by the count of months that actually had spend
 * (not all 12) so a category active for 3 months isn't diluted by 9 zeros.
 * Returns 0 when the series is empty or all-zero.
 */
export function averagePerActiveMonth(monthlyHistory: number[]): number {
  const active = monthlyHistory.filter((m) => m > 0)
  if (active.length === 0) return 0
  return active.reduce((sum, m) => sum + m, 0) / active.length
}

/**
 * Row label for {@link averagePerActiveMonth}, naming the divisor it used.
 *
 * The label was the flat string "<amount>/mo avg", sitting inches from a
 * sparkline titled "last 12 months", while the divisor was only the months that
 * HAD spend. A category with spend in 2 of 12 months therefore advertised a
 * figure 6x its own 12-month monthly average as if it were one -- and the
 * sparser the category, the bigger the overstatement.
 *
 * The mean itself is a legitimate statistic (it answers "when I do spend on
 * this, how much per month?"), so the divisor travels with the number instead,
 * exactly as `monthlyAvgLineLabelFor` does for the Expense Trend reference line.
 * Kept to "mo" abbreviations because this renders at 11px inside a row that also
 * carries the name, percentage, amount and sparkline.
 *
 * The AMOUNT LEADS the string on purpose. The meta line is `truncate` inside a
 * `min-w-0` flex child, so on a phone the tail is what gets cut -- putting the
 * qualifier last means an ellipsis eats "in 3 of 12 mo", never half of the
 * digits (the `₹12,91` class this repo already paid for once).
 *
 * Returns `null` when there is nothing to average, so callers can drop the
 * clause entirely rather than print a zero.
 */
export function monthlyAvgLabel(
  monthlyHistory: number[],
  formatMoney: (value: number) => string,
): string | null {
  const average = averagePerActiveMonth(monthlyHistory)
  if (average <= 0) return null
  const total = monthlyHistory.length
  const active = monthlyHistory.filter((m) => m > 0).length
  return active < total
    ? `${formatMoney(average)}/mo in ${active} of ${total} mo`
    : `${formatMoney(average)}/mo over ${total} mo`
}

/** Categories that get a colour of their own; the smaller ones share grey. */
const COLORED_CATEGORIES = 8

export function buildCategories(
  categoryData: { categories?: Record<string, Record<string, unknown>> } | undefined,
  colorMap: Record<string, string> | undefined,
  defaultColors: readonly string[],
  monthlyHistoryByCategory: Map<string, number[]>,
  categoryFilter: string | null | undefined,
): { categories: CategoryData[]; grandTotal: number } {
  if (!categoryData?.categories) return { categories: [], grandTotal: 0 }

  const total = Object.values(categoryData.categories)
    .reduce((sum, catData: Record<string, unknown>) => sum + Math.abs(catData.total as number), 0)

  const cats: CategoryData[] = Object.entries(categoryData.categories)
    .map(([category, catData]: [string, Record<string, unknown>]) => {
      const catTotal = Math.abs(catData.total as number)
      // Build subcategory list
      const subs: CategoryData['subcategories'] = []
      if (catData.subcategories) {
        Object.entries(catData.subcategories as Record<string, number>)
          .sort(([, a], [, b]) => Math.abs(b) - Math.abs(a))
          .forEach(([subcat, amount]) => {
            subs.push({
              name: subcat,
              amount: Math.abs(amount),
              percent: catTotal > 0 ? (Math.abs(amount) / catTotal) * 100 : 0,
            })
          })
      }

      return {
        name: category,
        total: catTotal,
        percent: total > 0 ? (catTotal / total) * 100 : 0,
        color: '',
        monthlyHistory: monthlyHistoryByCategory.get(category) ?? [],
        subcategories: subs,
      }
    })
    .sort((a, b) => b.total - a.total)

  // The largest categories get a colour each and the rest are grey. Mapped
  // colours are handed out first, so a filler cannot take one that belongs to a
  // smaller category; of two that map to the same colour, the larger keeps it.
  const used = new Set<string>()
  cats.forEach((cat, index) => {
    const mapped = colorMap?.[cat.name]
    if (index < COLORED_CATEGORIES && mapped && !used.has(mapped)) {
      cat.color = mapped
      used.add(mapped)
    }
  })
  cats.forEach((cat, index) => {
    if (cat.color) return
    if (index >= COLORED_CATEGORIES) {
      cat.color = SEMANTIC_COLORS.neutral
      return
    }
    cat.color = defaultColors.find((c) => !used.has(c)) ?? defaultColors[index % defaultColors.length]
    used.add(cat.color)
  })

  // When a category filter is active, narrow the visible set to that
  // single category. Falls back to full list if the filter doesn't
  // match any category (e.g. stale URL after category renamed).
  const filtered = categoryFilter
    ? cats.filter((c) => c.name === categoryFilter)
    : cats
  const visible = filtered.length > 0 ? filtered : cats

  return { categories: visible, grandTotal: total }
}

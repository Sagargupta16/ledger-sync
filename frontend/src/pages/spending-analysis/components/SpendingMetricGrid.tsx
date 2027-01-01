import { CalendarDays, Crown, Shapes, TrendingDown } from 'lucide-react'

import ProgressBar from '@/components/shared/ProgressBar'
import Sparkline from '@/components/shared/Sparkline'
import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { colors, rawColors } from '@/constants/colors'
import { formatCurrency, formatPercent } from '@/lib/formatters'

interface SpendingMetricGridProps {
  readonly totalSpending: number
  readonly monthlyAvgSpending: number
  /** States the divisor and, when the distribution is skewed, the typical month. */
  readonly monthlyAvgSubtitle: string
  readonly monthlyTrendData: Array<{ expense: number }>
  readonly topCategory: string
  readonly topCategoryAmount: number
  readonly categoriesCount: number
  readonly subcategoriesCount: number
}

export default function SpendingMetricGrid({
  totalSpending,
  monthlyAvgSpending,
  monthlyAvgSubtitle,
  monthlyTrendData,
  topCategory,
  topCategoryAmount,
  categoriesCount,
  subcategoriesCount,
}: SpendingMetricGridProps) {
  const topShare = totalSpending > 0 ? (topCategoryAmount / totalSpending) * 100 : 0
  return (
    <StatTiles label="Spending summary">
      <StatTile tone="ink" label="Total Spending" value={formatCurrency(totalSpending)} note="Selected period" icon={<TrendingDown />} color={colors.app.red} />
      <StatTile index={1} label="Monthly Avg" value={formatCurrency(monthlyAvgSpending)} note={monthlyAvgSubtitle} icon={<CalendarDays />} color={colors.app.blue}>
        {monthlyTrendData.length >= 2 && (
          <Sparkline
            data={monthlyTrendData.map((item) => item.expense)}
            color={rawColors.app.red}
            height={32}
            showTooltip={false}
            ariaLabel="Monthly spending trend"
          />
        )}
      </StatTile>
      <StatTile
        index={2}
        label="Top Category"
        value={topCategory}
        note={topShare > 0 ? `${formatCurrency(topCategoryAmount)}, ${formatPercent(topShare)} of spending` : undefined}
        icon={<Crown />}
        color={colors.app.orange}
      >
        {topShare > 0 && <ProgressBar value={topShare} color={colors.app.orange} />}
      </StatTile>
      <StatTile
        index={3}
        label="Categories"
        value={<>{categoriesCount}<span className="px-1 text-muted-foreground">/</span>{subcategoriesCount}</>}
        note="Categories / Subcategories"
        icon={<Shapes />}
        color={colors.app.purple}
      />
    </StatTiles>
  )
}

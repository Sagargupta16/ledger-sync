import { BarChart3, Percent, Receipt } from 'lucide-react'

import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { colors } from '@/constants/colors'
import { formatCurrency, formatCurrencyCompact, formatPercent } from '@/lib/formatters'
import type { GSTSummary } from '@/lib/gstCalculator'

interface Props {
  data: GSTSummary
}

export default function GSTSummaryCards({ data }: Readonly<Props>) {
  const topCategory = data.categoryBreakdown[0]

  return (
    <StatTiles label="GST summary" className="lg:grid-cols-3">
      <StatTile
        tone="ink"
        label="Estimated GST paid"
        value={formatCurrency(data.totalGST)}
        note={`on ${formatCurrencyCompact(data.totalSpending)} total spending`}
        icon={<Receipt />}
      />
      <StatTile
        index={1}
        label="Effective GST rate"
        value={formatPercent(data.effectiveRate)}
        note="Weighted average across categories"
        icon={<Percent />}
        color={colors.app.indigo}
      />
      <StatTile
        index={2}
        label="Top GST category"
        value={topCategory ? formatCurrency(topCategory.gstAmount) : '-'}
        note={topCategory?.category}
        icon={<BarChart3 />}
        color={colors.app.purple}
      />
    </StatTiles>
  )
}

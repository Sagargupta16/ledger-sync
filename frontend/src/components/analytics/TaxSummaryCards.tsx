import { Calculator, TrendingUp, TrendingDown, IndianRupee } from 'lucide-react'

import { StatTile, StatTiles } from '@/components/shared/StatTiles'
import { Money } from '@/components/ui'
import { colors } from '@/constants/colors'
import { formatPercent, percentChange } from '@/lib/formatters'

interface TaxSummaryCardsProps {
  isLoading: boolean
  netTaxableIncome: number
  grossTaxableIncome: number
  totalTax: number
  isProjecting?: boolean
  prevNetTaxableIncome?: number | null
  prevGrossTaxableIncome?: number | null
  prevTotalTax?: number | null
}

function YoyBadge({
  current,
  previous,
  higherIsBetter = true,
}: Readonly<{ current: number; previous: number | null | undefined; higherIsBetter?: boolean }>) {
  if (previous == null || previous === 0) return null
  const pct = percentChange(current, previous)
  if (pct === null || !Number.isFinite(pct)) return null

  const isUp = pct >= 0
  const Icon = isUp ? TrendingUp : TrendingDown
  const isGood = pct === 0 || isUp === higherIsBetter
  const color = isGood ? 'text-app-green' : 'text-app-red'
  const bg = isGood ? 'bg-app-green/10' : 'bg-app-red/10'

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${color} ${bg}`}>
      <Icon className="w-3 h-3" />
      {formatPercent(pct, true)}
    </span>
  )
}

export default function TaxSummaryCards({
  isLoading,
  netTaxableIncome,
  grossTaxableIncome,
  totalTax,
  isProjecting = false,
  prevNetTaxableIncome,
  prevGrossTaxableIncome,
  prevTotalTax,
}: Readonly<TaxSummaryCardsProps>) {
  const tiles = [
    {
      icon: <TrendingUp />,
      color: colors.app.green,
      label: isProjecting ? 'Cash take-home' : 'Income after estimated tax',
      amount: netTaxableIncome,
      previous: prevNetTaxableIncome,
      note: isProjecting ? 'Employment payroll after tax and employee EPF' : 'After estimated tax and known employee deductions',
    },
    {
      icon: <IndianRupee />,
      color: colors.app.blue,
      label: 'Taxable income',
      amount: grossTaxableIncome,
      previous: prevGrossTaxableIncome,
      note: 'Before standard deduction',
    },
    {
      icon: <Calculator />,
      color: colors.app.orange,
      label: isProjecting ? 'Estimated annual tax liability' : 'Tax on recorded income',
      amount: totalTax,
      previous: prevTotalTax,
      higherIsBetter: false,
      note: isProjecting ? 'Full-year employment and other recorded taxable income' : 'Liability if no further taxable income is received this FY',
    },
  ]

  return (
    <StatTiles label="Tax summary" className="lg:grid-cols-3">
      {tiles.map(({ amount, previous, higherIsBetter, ...tile }, index) => (
        <StatTile
          key={tile.label}
          {...tile}
          index={index}
          tone={index === 0 ? 'ink' : undefined}
          value={
            <span className="flex flex-wrap items-center gap-2">
              {isLoading ? '...' : <Money value={amount} compactBelowSm bold className="whitespace-normal text-left" />}
              {!isLoading && <YoyBadge current={amount} previous={previous} higherIsBetter={higherIsBetter} />}
            </span>
          }
        />
      ))}
    </StatTiles>
  )
}

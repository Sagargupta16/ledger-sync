import type { TotalsData } from '@/services/api/calculations'

import BillsTile from './BillsTile'
import BudgetsTile from './BudgetsTile'
import GoalsTile from './GoalsTile'
import NetWorthTile from './NetWorthTile'
import SafeToSpendTile from './SafeToSpendTile'
import SavedTile from './SavedTile'
import SpendTile from './SpendTile'
import WhereTile from './WhereTile'

/** The minimal Dashboard: eight pictures, each linking to the page behind it. */
export default function DashboardTiles({ totals, categories, period, settling }: Readonly<{
  totals: TotalsData | undefined
  categories: readonly { name: string; value: number }[]
  /** The dates the period-driven tiles cover. */
  period: string
  settling: boolean
}>) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-6 lg:gap-4">
      <SpendTile index={0} className="col-span-2 lg:col-span-4" />
      <SavedTile index={1} className="lg:col-span-2" totals={totals} period={period} settling={settling} />
      <SafeToSpendTile index={2} className="lg:col-span-2" />
      <NetWorthTile index={3} className="col-span-2 lg:col-span-2" />
      <WhereTile index={4} className="col-span-2 lg:col-span-2" categories={categories} period={period} settling={settling} />
      <BudgetsTile index={5} className="col-span-2 lg:col-span-3" />
      <GoalsTile index={6} className="col-span-2 lg:col-span-3" />
      <BillsTile index={7} className="col-span-2 lg:col-span-6" />
    </div>
  )
}

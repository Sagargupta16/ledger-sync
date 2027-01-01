import { useState, type ComponentProps } from 'react'

import { Wallet } from 'lucide-react'

import EmptyState from '@/components/shared/EmptyState'
import { ChartSkeleton } from '@/components/shared/LoadingSkeleton'
import ChartSection from '@/components/ui/ChartSection'
import ViewSwitch from '@/components/ui/ViewSwitch'

import { AccountsTable } from './AccountsTable'
import { AssetAllocationChart } from './AssetAllocationChart'

const VIEWS = [
  { value: 'class', label: 'By class' },
  { value: 'account', label: 'By account' },
] as const

type HoldingsView = (typeof VIEWS)[number]['value']

type HoldingsCardProps = ComponentProps<typeof AssetAllocationChart> &
  ComponentProps<typeof AccountsTable> & { readonly isLoading: boolean }

/** The same holdings two ways: by asset class or by account. */
export function HoldingsCard({ isLoading, assetAllocation, portfolioData, totalAccountCount }: Readonly<HoldingsCardProps>) {
  const [view, setView] = useState<HoldingsView>('class')
  const classes = `${assetAllocation.length} asset ${assetAllocation.length === 1 ? 'class' : 'classes'}`

  const body = () => {
    if (isLoading) return <ChartSkeleton />
    if (view === 'class') return <AssetAllocationChart assetAllocation={assetAllocation} />
    if (portfolioData.length === 0) {
      return <EmptyState icon={Wallet} title="No accounts holding money" description="Accounts appear here once they have a positive balance." variant="compact" />
    }
    return <AccountsTable portfolioData={portfolioData} totalAccountCount={totalAccountCount} />
  }

  return (
    <ChartSection
      titleId="asset-allocation-title"
      title="Asset Allocation"
      description={view === 'class' ? `Where your invested book value sits, across ${classes}.` : "Each account's book value and share."}
      headerClassName="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      action={<ViewSwitch options={VIEWS} value={view} onChange={setView} />}
    >
      {body()}
    </ChartSection>
  )
}

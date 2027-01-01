import { useState } from 'react'

import ViewSwitch from '@/components/ui/ViewSwitch'

import type { MerchantRow, MerchantStats } from '../types'
import MerchantConcentration from './MerchantConcentration'
import PayeeCurve from './PayeeCurve'

const VIEWS = [
  { value: 'curve', label: 'Curve' },
  { value: 'payees', label: 'Payees' },
] as const

const DESCRIPTIONS = {
  curve: 'How fast spend adds up, biggest payee first.',
  payees: 'The biggest payees, each with its share of tracked spend.',
} as const

interface PayeeConcentrationCardProps {
  readonly rows: readonly MerchantRow[]
  readonly stats: MerchantStats
  readonly spendByLabel: Record<string, number>
  readonly threshold: number
}

export default function PayeeConcentrationCard({ rows, stats, spendByLabel, threshold }: PayeeConcentrationCardProps) {
  const [view, setView] = useState<'curve' | 'payees'>('curve')

  return (
    <section className="ledger-panel min-w-0 p-panel" aria-labelledby="payee-concentration-title">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 id="payee-concentration-title" className="text-panel-title text-foreground">Which payees drive the spend</h2>
          <p className="mt-1 text-xs text-muted-foreground">{DESCRIPTIONS[view]}</p>
        </div>
        <ViewSwitch options={VIEWS} value={view} onChange={setView} />
      </div>
      {view === 'curve' ? (
        <PayeeCurve spendByLabel={spendByLabel} threshold={threshold} />
      ) : (
        <MerchantConcentration rows={rows} stats={stats} />
      )}
    </section>
  )
}

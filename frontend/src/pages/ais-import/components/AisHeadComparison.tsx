import { Check } from 'lucide-react'

import ProgressBar from '@/components/shared/ProgressBar'
import { Money } from '@/components/ui'
import { colors } from '@/constants/colors'
import { formatCurrency } from '@/lib/formatters'
import type { AisReconciliation } from '@/lib/tax/aisReconcile'

import { HEAD_LABEL } from '../aisImportLabels'

/** AIS amounts come in whole rupees, so paise alone are not a gap. */
const WHOLE_RUPEE = 1

/** Each income head as two bars on its own shared scale, AIS over ledger, with the gap between them. */
export default function AisHeadComparison({ heads }: Readonly<{ heads: AisReconciliation['heads'] }>) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">By income head</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          The gap is ledger minus AIS. Salary reads lower in the ledger, which holds take-home pay.
        </p>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-tile">
        {heads.map(({ head, ais, ledger }) => {
          const gap = ledger - ais
          const max = Math.max(ais, ledger)
          return (
            <li key={head} className="min-w-0 rounded-md bg-[var(--overlay-2)] p-3">
              <p className="mb-2 flex flex-wrap items-center justify-between gap-x-3 text-sm font-medium text-foreground">
                {HEAD_LABEL[head]}
                {Math.abs(gap) < WHOLE_RUPEE ? (
                  <span className="inline-flex items-center gap-1 text-xs text-app-green">
                    <Check className="size-3.5" aria-hidden="true" /> Matches
                  </span>
                ) : (
                  <span className="text-xs tabular-nums text-app-orange">
                    {gap > 0 ? '+' : '-'}{formatCurrency(Math.abs(gap))}
                  </span>
                )}
              </p>
              <HeadBar label="AIS" value={ais} max={max} color={colors.app.blue} />
              <HeadBar label="Ledger" value={ledger} max={max} color={colors.app.teal} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function HeadBar({ label, value, max, color }: Readonly<{ label: string; value: number; max: number; color: string }>) {
  return (
    <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_6.5rem] items-center gap-2 text-xs leading-6 text-muted-foreground">
      {label}
      <ProgressBar value={value} max={max} color={color} height={6} />
      <Money value={value} className="text-xs" />
    </div>
  )
}

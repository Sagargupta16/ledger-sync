import { Link } from 'react-router'

import { Money } from '@/components/ui'
import { ROUTES } from '@/constants'
import { useTaxAisSummary } from '@/hooks/api/useTaxAis'
import { formatDate } from '@/lib/formatters'

/**
 * The TDS saved from a year's AIS, for a year with no withholding estimate to
 * set it beside (every year but the running one). Shows nothing until an AIS
 * was imported for that year.
 */
export default function AisTdsCard({ taxYear }: Readonly<{ taxYear: string }>) {
  const ais = useTaxAisSummary(taxYear).data
  if (!ais) return null

  return (
    <section aria-label="TDS from your AIS" className="ledger-panel p-panel">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-panel-title">TDS from your AIS</h2>
        <span className="text-xs text-muted-foreground">Read on {formatDate(new Date(ais.updated_at))}</span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-tile sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">On salary</dt>
          <dd className="mt-1 text-lg"><Money value={ais.tds_salary} bold compactBelowSm /></dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">On other income</dt>
          <dd className="mt-1 text-lg"><Money value={ais.tds_other} bold compactBelowSm /></dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Total</dt>
          <dd className="mt-1 text-lg text-app-blue">
            <Money value={ais.tds_salary + ais.tds_other} bold compactBelowSm />
          </dd>
        </div>
      </dl>
      <p className="mt-4 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
        What the tax department has on record for this year. TCS is not included.{' '}
        <Link
          to={ROUTES.AIS_IMPORT}
          className="font-medium text-app-blue underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          Import again
        </Link>{' '}
        if the AIS has changed.
      </p>
    </section>
  )
}

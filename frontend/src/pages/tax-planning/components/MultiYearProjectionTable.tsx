
import { Sparkline } from '@/components/shared'
import { Money } from '@/components/ui'
import { rawColors } from '@/constants/colors'
import { usePaletteSnapshot } from '@/hooks/usePaletteSnapshot'
import { formatFYLabel } from '@/lib/dateUtils'
import { formatPercent, percentChange } from '@/lib/formatters'
import { parseFYStartYear } from '@/lib/taxCalculator'
import type { ProjectedFYBreakdown } from '@/types/salary'

interface Props {
  projections: ProjectedFYBreakdown[]
}

/** A palette key, not a hex: the sparkline SVG resolves it per render, so it follows a theme toggle. */
type TrendHue = 'green' | 'teal' | 'blue' | 'red'

const ROWS: Array<{
  label: string
  key: keyof ProjectedFYBreakdown
  colorClass: string
  trendHue: TrendHue
}> = [
  { label: 'Base Salary', key: 'baseSalary', colorClass: 'text-income', trendHue: 'green' },
  { label: 'Bonus', key: 'bonus', colorClass: 'text-income', trendHue: 'green' },
  { label: 'RSU Vesting', key: 'rsuIncome', colorClass: 'text-income', trendHue: 'green' },
  { label: 'Employee EPF', key: 'epf', colorClass: 'text-muted-foreground', trendHue: 'teal' },
  { label: 'Other', key: 'otherTaxable', colorClass: 'text-muted-foreground', trendHue: 'teal' },
  { label: 'Gross Taxable', key: 'grossTaxable', colorClass: 'text-foreground', trendHue: 'blue' },
  { label: 'Tax on configured salary only', key: 'totalTax', colorClass: 'text-expense', trendHue: 'red' },
  { label: 'Share tax withholding', key: 'rsuWithholding', colorClass: 'text-expense', trendHue: 'red' },
  { label: 'Cash take-home', key: 'cashTakeHome', colorClass: 'text-income', trendHue: 'green' },
  { label: 'Retained share value', key: 'netShareValue', colorClass: 'text-income', trendHue: 'teal' },
  { label: 'Combined net compensation', key: 'netCompensation', colorClass: 'text-income', trendHue: 'green' },
]

/** Total change across the projection horizon, not an annualized return. */
function totalGrowthPct(values: number[]): number | null {
  const first = values[0]
  const last = values.at(-1)
  if (first === undefined || last === undefined || first === 0) return null
  return percentChange(last, first)
}

export default function MultiYearProjectionTable({ projections }: Readonly<Props>) {
  // Subscribes to theme refreshes, so the sparklines repaint on a toggle.
  const app = usePaletteSnapshot(rawColors.app)
  const rates = projections.map((p) => p.effectiveTaxRate)
  const rateGrowth = totalGrowthPct(rates)

  return (
    <div className="ledger-panel p-panel">
      <div className="mb-4 flex items-start gap-3">
        <div className="min-w-0">
          <h3 className="text-panel-title">Multi-year projection</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {projections.length} year outlook based on salary structure and growth assumptions
          </p>
        </div>
      </div>

      {/* On phones the right edge fades while years lie beyond it; the blank strip after the table is what it covers at the end. */}
      <section
        className="relative overflow-x-auto overscroll-x-contain rounded-md max-sm:flex max-sm:mask-r-from-[calc(100%-2.5rem)] max-sm:after:w-8 max-sm:after:shrink-0 max-sm:after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        aria-label="Multi-year salary and tax projection"
      >
        <table
          className="w-full min-w-max text-sm"
          aria-describedby="multi-year-projection-note"
        >
          <caption className="sr-only">
            Multi-year salary and tax projection by fiscal year
          </caption>
          <thead className="table-head">
            <tr>
              <th
                scope="col"
                className="text-left py-2 px-3 text-muted-foreground font-medium max-sm:sticky max-sm:left-0 max-sm:z-10 max-sm:max-w-28 max-sm:text-xs max-sm:whitespace-normal"
              >
                Component
              </th>
              {projections.map((p) => (
                <th
                  key={p.fy}
                  scope="col"
                  className="text-right py-2 px-3 text-muted-foreground font-medium whitespace-nowrap"
                >
                  {formatFYLabel(parseFYStartYear(p.fy), p.fyStartMonth)}
                  {p.isProjected && (
                    <>
                      <span className="text-caption text-text-quaternary ml-1" aria-hidden>
                        *
                      </span>
                      <span className="sr-only"> projected</span>
                    </>
                  )}
                </th>
              ))}
              <th
                scope="col"
                className="hidden sm:table-cell text-right py-2 px-3 text-muted-foreground font-medium whitespace-nowrap"
              >
                Trend
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const values = projections.map((p) => p[row.key] as number)
              const hasAnyValue = values.some((v) => v !== 0)
              if (!hasAnyValue) return null
              const growth = totalGrowthPct(values)
              return (
                <tr key={row.key} className="border-b border-border/50">
                  <th
                    scope="row"
                    className="py-2.5 px-3 text-left font-medium text-foreground max-sm:sticky max-sm:left-0 max-sm:z-10 max-sm:bg-surface-dropdown max-sm:max-w-28 max-sm:text-xs max-sm:whitespace-normal"
                  >
                    {row.label}
                  </th>
                  {projections.map((p, i) => (
                    <td key={p.fy} className={`py-2.5 px-3 text-right ${row.colorClass}`}>
                      <Money value={values[i]} className={row.colorClass} />
                    </td>
                  ))}
                  <td className="hidden sm:table-cell py-2.5 px-3">
                    <div className="flex items-center justify-end gap-2">
                      {growth !== null && (
                        <span className="text-overline text-text-tertiary tabular-nums whitespace-nowrap">
                          {formatPercent(growth, true, 0)}
                        </span>
                      )}
                      <Sparkline
                        data={values}
                        variant="compact"
                        color={app[row.trendHue]}
                        ariaLabel={`${row.label} trend across ${projections.length} fiscal years`}
                      />
                    </div>
                  </td>
                </tr>
              )
            })}
            <tr className="border-b border-border/50">
              <th
                scope="row"
                className="py-2.5 px-3 text-left font-medium text-foreground max-sm:sticky max-sm:left-0 max-sm:z-10 max-sm:bg-surface-dropdown max-sm:max-w-28 max-sm:text-xs max-sm:whitespace-normal"
              >
                Tax rate on that salary
              </th>
              {projections.map((p) => (
                <td
                  key={p.fy}
                  className="py-2.5 px-3 text-right text-muted-foreground tabular-nums whitespace-nowrap"
                >
                  {formatPercent(p.effectiveTaxRate)}
                </td>
              ))}
              <td className="hidden sm:table-cell py-2.5 px-3">
                <div className="flex items-center justify-end gap-2">
                  {rateGrowth !== null && (
                    <span className="text-overline text-text-tertiary tabular-nums whitespace-nowrap">
                      {formatPercent(rateGrowth, true, 0)}
                    </span>
                  )}
                  <Sparkline
                    data={rates}
                    variant="compact"
                    color={app.orange}
                    ariaLabel={`Salary tax rate trend across ${projections.length} fiscal years`}
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <p id="multi-year-projection-note" className="text-xs text-text-tertiary mt-3">
        * Projected values based on growth assumptions. Actual figures may vary.
      </p>
    </div>
  )
}

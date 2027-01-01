import { formatCurrency } from '@/lib/formatters'

const ITEMS = [
  { label: 'Monthly gain', swatch: 'size-2.5 rounded-full bg-app-green' },
  { label: 'Monthly loss', swatch: 'size-2.5 rounded-full bg-app-red' },
  { label: 'Cumulative, right axis', swatch: 'w-5 border-t-2 border-dashed border-app-blue' },
]

/** The P&L chart's key, each swatch drawn like its mark: bars as dots, the running total as a dashed line. */
export default function ReturnsLegend() {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-2 text-muted-foreground">
      <ul aria-label="Chart series" className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
        {ITEMS.map(({ label, swatch }) => (
          <li key={label} className="flex items-center gap-2">
            <span className={`shrink-0 ${swatch}`} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
      <p className="text-[10px] tabular-nums">Break-even at {formatCurrency(0)}</p>
    </div>
  )
}

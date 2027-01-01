import SplitBar, { type SplitPart } from '@/components/shared/SplitBar'

interface Figure {
  readonly label: string
  readonly value: string
  readonly note?: string
}

interface SplitLegendItem extends Figure {
  /** Swatch colour, the same as its part of the bar; without one the line belongs to no part. */
  readonly fill?: string
}

interface SplitFigureProps extends Figure {
  /** A second figure at the right, such as a rate. `hint` is its hover explanation. */
  readonly aside?: Figure & { readonly hint?: string }
  /** Left out (or empty) when the figure cannot be split; the legend still shows. */
  readonly parts?: readonly SplitPart[]
  readonly legend: readonly SplitLegendItem[]
  /** Accessible name of the bar. */
  readonly barLabel: string
}

/** One large figure, the bar of what it is made of, and a legend with every amount. */
export default function SplitFigure({ label, value, note, aside, parts = [], legend, barLabel }: SplitFigureProps) {
  return (
    <div className="min-w-0">
      <dl className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="ledger-figure mt-1 text-2xl font-semibold leading-tight tracking-tight text-foreground [overflow-wrap:anywhere] sm:text-3xl">{value}</dd>
          {note && <dd className="mt-1 text-xs leading-5 text-text-tertiary">{note}</dd>}
        </div>
        {aside && (
          <div className="min-w-0 sm:text-right" title={aside.hint}>
            <dt className="text-xs text-muted-foreground">{aside.label}</dt>
            <dd className="ledger-figure mt-1 text-lg font-semibold text-foreground">{aside.value}</dd>
            {aside.note && <dd className="mt-1 text-xs leading-5 text-text-tertiary">{aside.note}</dd>}
          </div>
        )}
      </dl>
      {parts.length > 0 && <SplitBar parts={parts} ariaLabel={barLabel} className="mt-4" />}
      <dl className="mt-4 flex flex-col gap-x-10 gap-y-3 sm:flex-row sm:flex-wrap">
        {legend.map((item) => (
          <div key={item.label} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-3 sm:block">
            <dt className="flex items-center gap-2 text-xs leading-5 text-muted-foreground">
              {item.fill && <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.fill }} />}
              {item.label}
            </dt>
            <dd className="ledger-figure text-right text-sm font-semibold text-foreground sm:mt-0.5 sm:text-left sm:text-base">{item.value}</dd>
            {item.note && <dd className="col-span-2 text-xs leading-5 text-text-tertiary">{item.note}</dd>}
          </div>
        ))}
      </dl>
    </div>
  )
}

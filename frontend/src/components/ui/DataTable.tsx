import type { ReactNode } from 'react'
import { useId, useMemo, useState } from 'react'

import { motion } from 'motion/react'

import { useIsMobile } from '@/hooks/useIsMobile'

/** Card rows a phone shows before "Show all", where the desktop table would scroll inside `maxHeightClass`. */
const MOBILE_ROW_LIMIT = 10

type Align = 'left' | 'right' | 'center'
type SortDir = 'asc' | 'desc'

export interface DataTableColumn<T> {
  /** Unique key. Used for sort state, React keys, and (if the row is a plain object) default sortValue via `row[key]`. */
  readonly key: string
  readonly header: ReactNode
  readonly align?: Align
  /** Tailwind width class, e.g. `w-24`. Applied to both `<th>` and cells. */
  readonly widthClass?: string
  readonly sortable?: boolean
  /**
   * Value type, used to pick the first-click sort direction: numeric/date
   * columns default to descending (largest first -- the usual intent for
   * amounts), text columns to ascending (A→Z). Defaults to `'number'`.
   */
  readonly sortType?: 'number' | 'text'
  /** Override the value used for comparison. Default: `row[key]` when row is a string-keyed object. */
  readonly sortValue?: (row: T) => number | string
  readonly cell: (row: T, index: number) => ReactNode
  /** Per-row className override for this column (e.g. color based on sign of the value). */
  readonly cellClassName?: (row: T, index: number) => string
  /**
   * Label shown beside this column's value in the mobile card-stack layout
   * (when `mobileCards` is on). Defaults to the `header` if it's a string.
   * Set to `''` to render the value with no label (e.g. a primary name row).
   */
  readonly mobileLabel?: string
  /**
   * In mobile card mode, treat this column as the card's title row (rendered
   * full-width at the top, no label). Use for the primary identifying column.
   */
  readonly mobilePrimary?: boolean
}

interface DataTableProps<T> {
  readonly columns: readonly DataTableColumn<T>[]
  readonly rows: readonly T[]
  readonly rowKey: (row: T, index: number) => string
  readonly initialSort?: { key: string; dir: SortDir }
  /** Row fade-in on mount. Default false. Auto-disabled above 200 rows for perf. */
  readonly animateRows?: boolean
  readonly rowClassName?: (row: T, index: number) => string
  readonly emptyState?: ReactNode
  readonly ariaLabel?: string
  /** Keep the header row pinned while the body scrolls. Pair with `maxHeight`. */
  readonly stickyHeader?: boolean
  /** Max height (e.g. `max-h-96`) for a scrollable body. Phone cards never scroll in a box: they show the first rows and a "Show all" button. */
  readonly maxHeightClass?: string
  /**
   * Below the `sm` breakpoint (640px), render each row as a stacked label/value
   * row instead of a horizontally-scrolling table. Far more readable on phones
   * for wide tables. Columns use `mobileLabel` / `mobilePrimary` to lay out.
   */
  readonly mobileCards?: boolean
}

const ALIGN_CLASS: Record<Align, string> = {
  left: 'text-left',
  // `tabular-nums` keeps digit glyphs a uniform width so currency columns
  // line up vertically when rows have different decimal widths.
  right: 'text-right ledger-figure',
  center: 'text-center',
}

function defaultSortValue<T>(row: T, key: string): number | string {
  const v = (row as Record<string, unknown>)[key]
  if (typeof v === 'number' || typeof v === 'string') return v
  return ''
}

function compareValues(a: number | string, b: number | string): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b))
}

function ariaSort(
  active: boolean,
  dir: SortDir,
): 'ascending' | 'descending' | 'none' {
  if (!active) return 'none'
  return dir === 'asc' ? 'ascending' : 'descending'
}

function sortArrow(active: boolean, dir: SortDir): string {
  if (!active) return '↕'
  return dir === 'asc' ? '↑' : '↓'
}

export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  initialSort,
  animateRows = false,
  rowClassName,
  emptyState,
  ariaLabel,
  stickyHeader = false,
  maxHeightClass,
  mobileCards = false,
}: DataTableProps<T>) {
  const isMobile = useIsMobile()
  const mobileSortId = useId()
  const [sortKey, setSortKey] = useState<string | null>(initialSort?.key ?? null)
  const [sortDir, setSortDir] = useState<SortDir>(initialSort?.dir ?? 'desc')
  const [showAll, setShowAll] = useState(false)

  const sortedRows = useMemo(() => {
    if (sortKey === null) return rows
    const col = columns.find((c) => c.key === sortKey)
    if (col?.sortable !== true) return rows
    const getter = col.sortValue ?? ((r: T) => defaultSortValue(r, sortKey))
    const copy = [...rows]
    copy.sort((a, b) => {
      const cmp = compareValues(getter(a), getter(b))
      return sortDir === 'asc' ? cmp : -cmp
    })
    return copy
  }, [rows, columns, sortKey, sortDir])

  const defaultSortDirection = (key: string): SortDir => {
    const col = columns.find((candidate) => candidate.key === key)
    return col?.sortType === 'text' ? 'asc' : 'desc'
  }

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    // First click: text columns read most naturally A→Z (asc); numeric/date
    // columns default to largest-first (desc).
    setSortDir(defaultSortDirection(key))
  }

  if (rows.length === 0 && emptyState !== undefined) {
    return <>{emptyState}</>
  }

  const shouldAnimate = animateRows && sortedRows.length <= 200

  // Mobile row-stack: each row becomes a stacked label/value group so wide
  // tables don't force horizontal scrolling on phones. Sorting remains
  // available through a compact control because the desktop headers are gone.
  if (mobileCards && isMobile) {
    const labelFor = (col: DataTableColumn<T>) =>
      col.mobileLabel ?? (typeof col.header === 'string' ? col.header : '')
    const sortableColumns = columns.filter((col) => col.sortable === true)
    const capped = maxHeightClass !== undefined && sortedRows.length > MOBILE_ROW_LIMIT
    const shownRows = capped && !showAll ? sortedRows.slice(0, MOBILE_ROW_LIMIT) : sortedRows

    return (
      <div className="space-y-2">
        {sortableColumns.length > 0 && (
          <div className="ledger-control flex items-center gap-2 rounded-md border p-2">
            <label htmlFor={mobileSortId} className="shrink-0 text-xs font-medium text-text-tertiary">
              Sort by
            </label>
            <select
              id={mobileSortId}
              value={sortKey ?? ''}
              onChange={(event) => {
                const key = event.target.value
                setSortKey(key)
                setSortDir(defaultSortDirection(key))
              }}
              className="min-w-0 flex-1 rounded-md border border-border bg-surface-3 px-2 py-1.5 text-sm text-foreground"
            >
              {sortKey === null && (
                <option value="" disabled>
                  Choose field
                </option>
              )}
              {sortableColumns.map((col) => (
                <option key={col.key} value={col.key}>
                  {typeof col.header === 'string' ? col.header : labelFor(col) || col.key}
                </option>
              ))}
            </select>
            {sortKey !== null && (
              <button
                type="button"
                onClick={() => setSortDir((dir) => (dir === 'asc' ? 'desc' : 'asc'))}
                aria-label={`Change sort to ${sortDir === 'asc' ? 'descending' : 'ascending'}`}
                className="min-h-11 rounded-md border border-border px-3 text-sm font-medium text-foreground"
              >
                {sortDir === 'asc' ? 'Asc' : 'Desc'}
              </button>
            )}
          </div>
        )}
        <ul
          className="m-0 list-none divide-y divide-[var(--hairline-1)] border-y border-[var(--hairline-1)] p-0"
          aria-label={ariaLabel}
        >
          {shownRows.map((row, i) => {
            const primary = columns.find((c) => c.mobilePrimary)
            const rest = columns.filter((c) => !c.mobilePrimary)
            return (
              <li
                key={rowKey(row, i)}
                className={`py-3 ${rowClassName?.(row, i) ?? ''}`.trim()}
              >
                {primary && (
                  <div className={`mb-2 font-medium ${primary.cellClassName?.(row, i) ?? ''}`.trim()}>
                    {primary.cell(row, i)}
                  </div>
                )}
                <dl className="grid grid-cols-1 gap-x-3 gap-y-1.5 sm:grid-cols-2">
                  {rest.map((col) => (
                    <div key={col.key} className="flex min-w-0 items-start justify-between gap-2">
                      <dt className="min-w-0 break-words text-xs font-medium text-text-tertiary">{labelFor(col)}</dt>
                      <dd className={`ledger-figure min-w-0 max-w-[75%] shrink-0 break-words text-right text-sm ${col.cellClassName?.(row, i) ?? ''}`.trim()}>
                        {col.cell(row, i)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            )
          })}
        </ul>
        {capped && (
          <button
            type="button"
            onClick={() => setShowAll((all) => !all)}
            aria-expanded={showAll}
            className="min-h-11 w-full rounded-full border border-border text-sm font-medium text-foreground"
          >
            {showAll ? 'Show fewer' : `Show all ${sortedRows.length}`}
          </button>
        )}
      </div>
    )
  }

  const scrollClass = [
    'overflow-x-auto data-table-scroll',
    maxHeightClass ? `${maxHeightClass} overflow-y-auto` : '',
  ].join(' ').trim()
  const theadClass = stickyHeader ? 'table-head sticky top-0 z-10' : 'table-head'
  const justifyForAlign: Record<Align, string> = {
    left: 'justify-start',
    right: 'justify-end',
    center: 'justify-center',
  }

  return (
    <div className={scrollClass}>
      <table className="w-full" aria-label={ariaLabel}>
        <thead className={theadClass}>
          <tr>
            {columns.map((col) => {
              const alignClass = ALIGN_CLASS[col.align ?? 'left']
              const widthClass = col.widthClass ?? ''
              const baseClass = `px-3 py-1 text-[11px] font-medium text-text-tertiary ${alignClass} ${widthClass}`

              if (col.sortable !== true) {
                return (
                  <th key={col.key} className={baseClass.trim()}>
                    {col.header}
                  </th>
                )
              }

              const isActive = sortKey === col.key
              const arrow = sortArrow(isActive, sortDir)

              return (
                <th
                  key={col.key}
                  className={baseClass.trim()}
                  aria-sort={ariaSort(isActive, sortDir)}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className={`inline-flex min-h-11 min-w-11 w-full select-none items-center gap-1 rounded ${justifyForAlign[col.align ?? 'left']} transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] lg:pointer-fine:min-h-8 lg:pointer-fine:min-w-0`}
                  >
                    {col.header}
                    <span
                      aria-hidden
                      className={isActive ? 'text-foreground' : 'text-text-quaternary'}
                    >
                      {arrow}
                    </span>
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row, i) => {
            const key = rowKey(row, i)
            const rowCls = rowClassName?.(row, i) ?? ''
            const baseRowCls = `border-b border-[var(--hairline-1)] transition-colors hover:bg-[var(--overlay-2)] last:border-b-0 ${rowCls}`.trim()

            if (shouldAnimate) {
              return (
                <motion.tr
                  key={key}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.015, 0.1), duration: 0.18 }}
                  className={baseRowCls}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3 py-2.5 text-[13px] ${ALIGN_CLASS[col.align ?? 'left']} ${col.cellClassName?.(row, i) ?? ''}`.trim()}
                    >
                      {col.cell(row, i)}
                    </td>
                  ))}
                </motion.tr>
              )
            }

            return (
              <tr key={key} className={baseRowCls}>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-3 py-2.5 text-[13px] ${ALIGN_CLASS[col.align ?? 'left']} ${col.cellClassName?.(row, i) ?? ''}`.trim()}
                  >
                    {col.cell(row, i)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Types and shading behind Heatmap. */

export interface HeatmapColumn {
  readonly key: string
  /** Full name, such as "Jan ’26": the readout and the table. */
  readonly name: string
  /** Short axis label, such as "Jan". */
  readonly label: string
  /** Second axis line, such as the year on a January. */
  readonly sublabel?: string
}

export interface HeatmapRow {
  readonly name: string
  /** One value per column. */
  readonly values: readonly number[]
  readonly total: number
}

const LIGHTEST = 12
const DARKEST = 92
/** From here up the fill is strong enough to need the card colour as its text. */
const INVERT_FROM = 0.85

/** Fill and text of a cell at `strength` 0 to 1; an empty cell keeps the track colour. */
export function cellPaint(strength: number): { backgroundColor: string; color: string } {
  if (strength <= 0) return { backgroundColor: 'var(--overlay-2)', color: 'var(--color-muted-foreground)' }
  const mix = Math.round(LIGHTEST + (DARKEST - LIGHTEST) * Math.min(1, strength))
  return {
    backgroundColor: `color-mix(in srgb, var(--color-app-blue) ${mix}%, var(--color-surface-1))`,
    color: strength >= INVERT_FROM ? 'var(--color-surface-1)' : 'var(--color-foreground)',
  }
}

/**
 * Shared chart color palettes for consistent styling across all charts.
 *
 * All colors derive from rawColors (which reads CSS variables at runtime),
 * so changing index.css propagates to charts automatically.
 */

import { rawColors, onRawColorsRefresh } from './colors'

// Palette builders read rawColors.app/financial fresh each call, so the arrays
// can be rebuilt in place on theme toggle (see refreshChartConstants). The
// elements are primitive hex strings captured at build time -- rebuilding is
// what keeps series colors tracking the active theme.
const buildChartColors = () => {
  const c = rawColors.app
  // The order is measured: neighbours stay apart for red-green and blue-yellow
  // colour blindness in both themes, and red comes last because it means spending.
  return [c.blue, c.pink, c.yellow, c.teal, c.orange, c.purple, c.green, c.indigo, c.red]
}

// Mutable array (stable identity for importers), rebuilt in place on theme toggle.
export const CHART_COLORS: string[] = buildChartColors()

// Semantic colors for charts. Values resolve from rawColors at module load and
// are rebuilt in place by refreshChartConstants() on theme toggle, so the keys
// stay stable for all consumers while the underlying colors track the theme.
export const SEMANTIC_COLORS = {
  income:     rawColors.financial.income,
  expense:    rawColors.financial.expense,
  savings:    rawColors.financial.savings,
  transfer:   rawColors.financial.transfer,
  investment: rawColors.financial.investment,
  positive:   rawColors.financial.income,
  negative:   rawColors.financial.expense,
  neutral:    rawColors.chart.neutral,
  muted:      rawColors.chart.muted,
}

/**
 * Canonical Tailwind text-colour class for a transaction-type label.
 *
 * Mirrors ``SEMANTIC_COLORS`` so a future hue change only needs to update
 * one place. Used by transaction tables, recent-transactions widgets, and
 * anywhere else income / expense / transfer text wants the right tint.
 */
export function getSemanticTextClass(type: string): string {
  if (type === 'Income') return 'text-app-green'
  if (type === 'Expense') return 'text-app-red'
  if (type === 'Transfer' || type === 'Transfer-In' || type === 'Transfer-Out') {
    return 'text-app-teal'
  }
  return 'text-text-secondary'
}

/**
 * Canonical Tailwind badge classes (background + text + border) for a
 * transaction-type pill. Used by upload preview, transaction lists, etc.
 */
export function getSemanticBadgeClass(type: string): string {
  if (type === 'Income') return 'bg-app-green/20 text-app-green border-app-green/30'
  if (type === 'Expense') return 'bg-app-red/20 text-app-red border-app-red/30'
  if (type === 'Transfer-Out') return 'bg-app-orange/20 text-app-orange border-app-orange/30'
  if (type === 'Transfer-In') return 'bg-app-blue/20 text-app-blue border-app-blue/30'
  if (type === 'Transfer') return 'bg-app-teal/20 text-app-teal border-app-teal/30'
  return 'bg-[var(--overlay-2)] text-text-secondary border-[var(--hairline-2)]'
}

// Get color by index with wrap-around
export const getChartColor = (index: number): string => {
  return CHART_COLORS[index % CHART_COLORS.length]
}

// Chart chrome (grid, axis text, tooltip, reference lines) reads the --chart-*
// CSS variables directly in the chart kit, so only the series palettes below
// need resolved strings.

/**
 * Re-sync the derived chart constants from the (already-rebuilt) `rawColors`
 * after a theme toggle. Mutates each exported object in place so every
 * importer keeps a stable reference while its values update.
 * Registered with colors.ts so refreshRawColors() drives it.
 */
function rebuildPalette(target: string[], next: string[]): void {
  target.length = 0
  target.push(...next)
}

function refreshChartConstants(): void {
  rebuildPalette(CHART_COLORS, buildChartColors())

  SEMANTIC_COLORS.income = rawColors.financial.income
  SEMANTIC_COLORS.expense = rawColors.financial.expense
  SEMANTIC_COLORS.savings = rawColors.financial.savings
  SEMANTIC_COLORS.transfer = rawColors.financial.transfer
  SEMANTIC_COLORS.investment = rawColors.financial.investment
  SEMANTIC_COLORS.positive = rawColors.financial.income
  SEMANTIC_COLORS.negative = rawColors.financial.expense
  SEMANTIC_COLORS.neutral = rawColors.chart.neutral
  SEMANTIC_COLORS.muted = rawColors.chart.muted
}

onRawColorsRefresh(refreshChartConstants)

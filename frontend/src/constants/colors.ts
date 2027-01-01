/**
 * Centralized App Color Palette
 *
 * Single source of truth: CSS variables in index.css.
 * This file reads computed values at runtime so JS/SVG always
 * match whatever is defined in CSS -- change index.css and everything updates.
 *
 * Usage in components:
 * - Tailwind classes: `text-app-blue`, `bg-app-green/20`, etc.
 * - Inline styles:   `colors.app.blue` (returns `var(--mark-blue)`)
 * - SVG/canvas:      `rawColors.app.blue` (returns resolved hex like `#568ef9`)
 */

// Helper to reference CSS variables (for inline style props)
export const cssVar = (variable: string) => `var(${variable})`

/**
 * Read a CSS custom property's computed hex value from :root.
 * Falls back to the provided default if DOM isn't available (SSR).
 */
function resolveColor(varName: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  return value || fallback
}

/**
 * Convert a resolved hex color to an rgba string at a given opacity.
 * Handles both #RRGGBB and #RGB formats.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '')
  const r = Number.parseInt(cleaned.length === 3 ? cleaned[0] + cleaned[0] : cleaned.slice(0, 2), 16)
  const g = Number.parseInt(cleaned.length === 3 ? cleaned[1] + cleaned[1] : cleaned.slice(2, 4), 16)
  const b = Number.parseInt(cleaned.length === 3 ? cleaned[2] + cleaned[2] : cleaned.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * A chart colour taken toward the text colour until it reads as an icon (80) or
 * as words (62) on a card, in either theme. For a hue that is only known at run
 * time; a fixed one has `colors.appText`.
 */
export function readable(color: string, keep: 80 | 62 = 80): string {
  return `color-mix(in oklab, ${color} ${keep}%, var(--color-foreground))`
}

// ─── CSS var() references (for React inline styles) ──────────────────────────

export const colors = {
  /** The fill of each hue: bars, lines, dots. For words in a hue use `appText`. */
  app: {
    blue: cssVar('--mark-blue'),
    green: cssVar('--mark-green'),
    red: cssVar('--mark-red'),
    orange: cssVar('--mark-orange'),
    yellow: cssVar('--mark-yellow'),
    teal: cssVar('--mark-teal'),
    purple: cssVar('--mark-purple'),
    pink: cssVar('--mark-pink'),
    indigo: cssVar('--mark-indigo'),
  },
  /** The same hues for words, 4.5:1 on a card in both themes. */
  appText: {
    blue: cssVar('--color-app-blue'),
    green: cssVar('--color-app-green'),
    red: cssVar('--color-app-red'),
    orange: cssVar('--color-app-orange'),
    yellow: cssVar('--color-app-yellow'),
    teal: cssVar('--color-app-teal'),
    purple: cssVar('--color-app-purple'),
    pink: cssVar('--color-app-pink'),
    indigo: cssVar('--color-app-indigo'),
  },
  financial: {
    income: cssVar('--mark-green'),
    expense: cssVar('--mark-red'),
    savings: cssVar('--mark-purple'),
    transfer: cssVar('--mark-teal'),
    investment: cssVar('--mark-blue'),
  },
  text: {
    primary: cssVar('--color-text-primary'),
    secondary: cssVar('--color-text-secondary'),
    tertiary: cssVar('--color-text-tertiary'),
    quaternary: cssVar('--color-text-quaternary'),
  },
  ui: {
    background: cssVar('--color-background'),
    foreground: cssVar('--color-foreground'),
    card: cssVar('--color-card'),
    cardForeground: cssVar('--color-card-foreground'),
    border: cssVar('--color-border'),
    borderStrong: cssVar('--color-border-strong'),
    muted: cssVar('--color-muted'),
    mutedForeground: cssVar('--color-muted-foreground'),
  },
} as const

// ─── Resolved hex values (for SVG, canvas -- reads from CSS at runtime) ──────

/** Call once after DOM is ready (e.g. in a top-level useEffect or module scope). */
function buildRawColors() {
  const r = (v: string, fb: string) => resolveColor(v, fb)
  return {
    app: {
      blue: r('--mark-blue', '#568ef9'),
      green: r('--mark-green', '#26b76e'),
      red: r('--mark-red', '#ec5b59'),
      orange: r('--mark-orange', '#e67a2a'),
      yellow: r('--mark-yellow', '#dda734'),
      teal: r('--mark-teal', '#00b0be'),
      purple: r('--mark-purple', '#a376e9'),
      pink: r('--mark-pink', '#e9609e'),
      indigo: r('--mark-indigo', '#6b6fe8'),
    },
    financial: {
      income: r('--mark-green', '#26b76e'),
      expense: r('--mark-red', '#ec5b59'),
      savings: r('--mark-purple', '#a376e9'),
      transfer: r('--mark-teal', '#00b0be'),
      investment: r('--mark-blue', '#568ef9'),
    },
    text: {
      primary:    r('--color-text-primary',    '#f5f5f7'),
      secondary:  r('--color-text-secondary',  '#8e8e93'),
      tertiary:   r('--color-text-tertiary',   '#7c7c80'),
      quaternary: r('--color-text-quaternary', '#48484a'),
    },
    // Foreground for accent-colored surfaces (blue/green pill fills, primary
    // buttons). Kept as a dedicated token so it stays white even in light
    // theme -- the accent background is bright enough that white text has
    // AA contrast in both themes.
    onAccent: r('--color-on-accent', '#ffffff'),
    // Page canvas, for surfaces outside CSS (e.g. the mobile theme-color meta).
    surface: {
      background: r('--color-background', '#0a0e16'),
    },
    // Chart neutrals as concrete strings for JS callers; the chart kit's chrome
    // reads the --chart-* vars directly.
    chart: {
      referenceLine: r('--chart-reference-line', 'rgba(255, 255, 255, 0.15)'),
      svgStroke:     r('--chart-svg-stroke', 'rgba(255, 255, 255, 0.08)'),
      neutral:       r('--chart-neutral', '#98a1b1'),
      muted:         r('--chart-muted', '#6c7587'),
    },
  }
}

// Resolved once at module load (DOM is ready by the time React renders)
export const rawColors = buildRawColors()

/**
 * Subscribers notified after `rawColors` is rebuilt. chartColors.ts registers
 * one to re-sync its derived `CHART_*` constants. Kept as a registry (rather
 * than importing chartColors here) so the dependency only flows one way:
 * chartColors imports colors, never the reverse.
 */
const rawColorsListeners = new Set<() => void>()

/** Register a callback to run after each `refreshRawColors()`. */
export function onRawColorsRefresh(listener: () => void): void {
  rawColorsListeners.add(listener)
}

let rawColorsVersion = 0
const versionSubscribers = new Set<() => void>()

/** `useSyncExternalStore` subscription for palette refreshes (see hooks/usePaletteSnapshot). */
export function subscribeRawColorsVersion(subscriber: () => void): () => void {
  versionSubscribers.add(subscriber)
  return () => {
    versionSubscribers.delete(subscriber)
  }
}

export function getRawColorsVersion(): number {
  return rawColorsVersion
}

/**
 * Rebuild the resolved color values IN PLACE on the existing `rawColors`
 * object, preserving its identity so modules that imported `rawColors` (and the
 * derived `CHART_*` constants in chartColors.ts) keep their reference and just
 * see fresh values. Call after a theme toggle (see lib/theme.ts applyTheme) so
 * charts repaint with the active theme's chart colors.
 */
export function refreshRawColors(): void {
  const next = buildRawColors()
  Object.assign(rawColors.app, next.app)
  Object.assign(rawColors.financial, next.financial)
  Object.assign(rawColors.text, next.text)
  Object.assign(rawColors.chart, next.chart)
  Object.assign(rawColors.surface, next.surface)
  for (const listener of rawColorsListeners) listener()
  // Bumped only after every in-place rebuild above, so a palette snapshot taken
  // for the new version never copies a palette whose listener has not run yet.
  rawColorsVersion += 1
  for (const subscriber of versionSubscribers) subscriber()
}

// ─── MetricCard color configs (derived from rawColors) ───────────────────────

/** The accents a metric's icon can take. */
export type MetricColor = 'green' | 'red' | 'blue' | 'purple' | 'yellow' | 'teal' | 'orange' | 'indigo'

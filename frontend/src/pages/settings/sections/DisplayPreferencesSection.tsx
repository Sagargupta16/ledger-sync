/**
 * Display & Preferences section - display currency, time range, appearance.
 *
 * Currency selection auto-derives number format, symbol, and position
 * from the CURRENCIES metadata map.
 */

import { useMemo } from 'react'
import {
  Accessibility,
  Moon,
  Settings2,
  Sparkles,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import {
  BASE_CURRENCY,
  CURRENCIES,
  getCurrencyMeta,
  selectableCurrencies,
} from '@/constants/currencies'
import { useExchangeRate } from '@/hooks/api/useExchangeRate'
import { useThemeStore } from '@/store/themeStore'
import { useMotionStore, type MotionMode } from '@/store/motionStore'
import { formatDate } from '@/lib/formatters'
import type { ThemeMode } from '@/lib/theme'
import { TIME_RANGE_OPTIONS } from '../types'
import type { LocalPrefs, LocalPrefKey } from '../types'
import { Section, FieldHint, FieldLabel, FieldLegend } from '../sectionPrimitives'
import { selectClass } from '../styles'

interface Props {
  index: number
  localPrefs: LocalPrefs
  updateLocalPref: <K extends LocalPrefKey>(key: K, value: LocalPrefs[K]) => void
}

const THEME_OPTIONS: { value: ThemeMode; label: string; Icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
]

const MOTION_OPTIONS: {
  value: MotionMode
  label: string
  description: string
  Icon: LucideIcon
}[] = [
  {
    value: 'full',
    label: 'Full',
    description: 'Reveals, transitions, and animated figures',
    Icon: Sparkles,
  },
  {
    value: 'reduced',
    label: 'Reduced',
    description: 'Immediate state changes with the same content',
    Icon: Accessibility,
  },
]

export default function DisplayPreferencesSection({
  index,
  localPrefs,
  updateLocalPref,
}: Readonly<Props>) {
  const themeMode = useThemeStore((s) => s.mode)
  const setThemeMode = useThemeStore((s) => s.setMode)
  const motionMode = useMotionStore((state) => state.mode)
  const setMotionMode = useMotionStore((state) => state.setMode)
  // Shares the app-wide rates query by key, so this adds no request.
  const { ratedCodes } = useExchangeRate()
  const selected = localPrefs.display_currency ?? BASE_CURRENCY

  // Same rule as the sidebar switcher: offer only currencies the served rates
  // can price. `Object.values(CURRENCIES)` offered the whole metadata catalogue,
  // which is how AED stayed selectable here even though the live feed does not
  // carry it -- see `selectableCurrencies`.
  //
  // A currency already persisted on the account is kept in the list even when
  // unpriced. Dropping it would leave this controlled `<select>` with a value
  // matching no option, which browsers render as the first option instead -- so
  // the settings page would claim a currency the account is not set to, and any
  // unrelated Save would silently rewrite the preference to it.
  const currencyList = useMemo(() => {
    const offered = selectableCurrencies(ratedCodes)
    if (offered.some((c) => c.code === selected) || !(selected in CURRENCIES)) return offered
    return [...offered, CURRENCIES[selected]]
  }, [ratedCodes, selected])

  const handleCurrencyChange = (code: string) => {
    const meta = getCurrencyMeta(code)
    updateLocalPref('display_currency', code)
    updateLocalPref('number_format', meta.numberFormat)
    updateLocalPref('currency_symbol', meta.symbol)
    updateLocalPref('currency_symbol_position', meta.symbolPosition)
  }

  const selectedMeta = getCurrencyMeta(selected)

  return (
    <Section
      index={index}
      icon={Settings2}
      title="Display & Preferences"
      description="Display currency, time ranges, and appearance"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-tile">
        {/* Display Currency */}
        <div>
          <FieldLabel htmlFor="display-currency">Display Currency</FieldLabel>
          <select
            id="display-currency"
            value={selected}
            onChange={(e) => handleCurrencyChange(e.target.value)}
            className={selectClass}
          >
            {currencyList.map((c) => (
              <option key={c.code} value={c.code} className="bg-background">
                {c.symbol} {c.name} ({c.code})
              </option>
            ))}
          </select>
          <FieldHint>
            {selected !== BASE_CURRENCY && ratedCodes.length > 0 && !ratedCodes.includes(selected)
              ? `No live rate for ${selected} right now, so amounts stay in ${BASE_CURRENCY}`
              : 'All amounts will be converted using live exchange rates'}
          </FieldHint>
        </div>

        {/* Derived preferences (read-only) */}
        <div>
          <FieldLegend>Format (auto)</FieldLegend>
          <div className="px-3 py-2 bg-[var(--overlay-2)] border border-border/50 rounded-lg text-sm text-muted-foreground">
            {selectedMeta.numberFormat === 'indian' ? 'Indian (1,00,000)' : 'International (100,000)'}
            {' '}&middot;{' '}
            Symbol: {selectedMeta.symbol} ({selectedMeta.symbolPosition})
          </div>
        </div>

        {/* Default Time Range */}
        <div>
          <FieldLabel htmlFor="time-range">Default Time Range</FieldLabel>
          <select
            id="time-range"
            value={localPrefs.default_time_range}
            onChange={(e) => updateLocalPref('default_time_range', e.target.value)}
            className={selectClass}
          >
            {TIME_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-background">
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Earning Start Date */}
        <div className="md:col-span-2">
          <FieldLabel htmlFor="earning-start-date">Earning Start Date</FieldLabel>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <input
              id="earning-start-date"
              type="date"
              value={localPrefs.earning_start_date ?? ''}
              onChange={(e) => updateLocalPref('earning_start_date', e.target.value || null)}
              className={`${selectClass} w-auto`}
            />
            <label
              htmlFor="use-earning-start-date"
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--focus-ring)] lg:pointer-fine:min-h-10"
            >
              <input
                id="use-earning-start-date"
                type="checkbox"
                checked={localPrefs.use_earning_start_date}
                disabled={!localPrefs.earning_start_date}
                onChange={(e) => updateLocalPref('use_earning_start_date', e.target.checked)}
                className="w-4 h-4 rounded bg-[var(--overlay-2)] border-border text-primary focus:ring-primary disabled:opacity-40"
              />
              <span className="text-sm text-foreground">Use as analytics start</span>
            </label>
          </div>
          {localPrefs.use_earning_start_date && localPrefs.earning_start_date && (
            <p className="mt-1.5 text-xs text-app-green">
              Analytics from{' '}
              {formatDate(localPrefs.earning_start_date, {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          )}
        </div>

        {/* Appearance -- applied immediately (not part of the staged Save). */}
        <div className="md:col-span-2 lg:col-span-3">
          <FieldLegend>Appearance</FieldLegend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Theme">
            {THEME_OPTIONS.map(({ value, label, Icon }) => (
              <label
                key={value}
                htmlFor={`theme-${value}`}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--focus-ring)] has-[:focus-visible]:ring-offset-2 lg:pointer-fine:min-h-10 ${
                  themeMode === value
                    ? 'bg-primary/15 border-primary text-foreground font-medium'
                    : 'bg-surface-hover border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                <input
                  id={`theme-${value}`}
                  type="radio"
                  name="theme"
                  value={value}
                  checked={themeMode === value}
                  onChange={() => setThemeMode(value)}
                  className="sr-only"
                />
                <Icon className="w-4 h-4" />
                {label}
              </label>
            ))}
          </div>
          <FieldHint>New users start on their device's light/dark preference.</FieldHint>
        </div>

        <div className="md:col-span-2 lg:col-span-3">
          <FieldLegend>Motion</FieldLegend>
          <div
            className="grid gap-2 sm:grid-cols-2"
            role="radiogroup"
            aria-label="Motion"
          >
            {MOTION_OPTIONS.map(({ value, label, description, Icon }) => (
              <label
                key={value}
                htmlFor={`motion-${value}`}
                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--focus-ring)] has-[:focus-visible]:ring-offset-2 ${
                  motionMode === value
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border bg-surface-hover text-muted-foreground hover:text-foreground'
                }`}
              >
                <input
                  id={`motion-${value}`}
                  type="radio"
                  name="motion"
                  value={value}
                  checked={motionMode === value}
                  onChange={() => setMotionMode(value)}
                  className="sr-only"
                />
                <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="mt-0.5 block text-xs text-text-tertiary">
                    {description}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <FieldHint>Motion is stored on this device and applies immediately.</FieldHint>
        </div>
      </div>
    </Section>
  )
}

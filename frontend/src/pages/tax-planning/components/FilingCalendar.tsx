import { useId, useMemo } from 'react'
import { motion } from 'motion/react'

import { getTodayKey } from '@/lib/dateUtils'
import { filingDeadlines, hasBusinessIncome } from '@/lib/tax/filingDeadlines'
import { isAct2025Year } from '@/lib/tax-config'
import { FY_START_MONTH } from '@/lib/taxCalculator'
import { selectRsuGrants, usePreferencesStore } from '@/store/preferencesStore'
import { fadeUpItem } from '@/constants/animations'

import type { TaxPlanningModel } from '../useTaxPlanning'
import FilingTimeline from './FilingTimeline'

/**
 * The return duty for a foreign-asset holder. Tax Year 2026-27 on: 2025 Act
 * s.263(1)(a)(ix) (owner PDF, Wayback snapshot 2026-06-12). AY 2026-27: the
 * foreign-asset proviso to 1961 Act s.139(1) (inserted by Finance Act 2012; its
 * ordinal was not re-read, so the copy does not cite one), with ITR-2 Schedule
 * FA on a calendar-year basis per the AY 2026-27 offline utility v1.4
 * (https://www.incometax.gov.in/iec/foportal/sites/default/files/2026-08/ITR2_AY_26-27_V1.4.zip).
 * Unvested RSUs are left out: no source read settles whether they are reported.
 */
function foreignAssetNote(taxYearStart: number): string {
  const lead = 'RSU grants are on file. Vested shares of a company listed outside India are a foreign asset:'
  return isAct2025Year(taxYearStart)
    ? `${lead} a resident (not NOR) must file a return even at zero tax (s.263(1)(a)(ix)) and report them in Schedule FA.`
    : `${lead} a resident (not NOR) must file a return even with no tax due (the foreign-asset proviso to s.139(1))`
      + ` and list them in ITR-2 Schedule FA, which covers January to December ${taxYearStart}.`
}

interface Props {
  planning: TaxPlanningModel
}

/** Return, belated and revised deadlines for the selected tax year. */
export default function FilingCalendar({ planning }: Readonly<Props>) {
  const headingId = useId()
  const rsuGrants = usePreferencesStore(selectRsuGrants)
  const incomeGroups = planning.currentFYData?.incomeGroups
  // Only rows the page taxes: business income classified as non-taxable is not in the estimate either.
  const businessIncome = useMemo(
    () => hasBusinessIncome(Object.values(incomeGroups ?? {}).flatMap((group) => group.transactions)),
    [incomeGroups],
  )
  // Statutory dates follow the April to March tax year; the advance-tax panel explains the gate.
  if (planning.fiscalYearStartMonth !== FY_START_MONTH) return null

  const calendar = filingDeadlines(planning.fyYear, businessIncome)
  const today = getTodayKey()

  return (
    <motion.section variants={fadeUpItem} aria-labelledby={headingId} className="ledger-panel p-panel">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={headingId} className="text-panel-title">Filing calendar</h2>
        {calendar && <span className="text-xs text-muted-foreground">{calendar.yearLabel}</span>}
      </div>
      {calendar ? (
        <>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Return dates for {calendar.scope}, under the {calendar.act}.
            Statutory dates, which CBDT can extend. A computation aid, not tax advice.
          </p>
          <FilingTimeline
            deadlines={calendar.deadlines}
            today={today}
            opens={`${planning.fyYear + 1}-04-01`}
            label={`Filing deadlines, ${calendar.yearLabel}`}
          />
          {calendar.caveat && (
            <p className="mt-3 text-xs leading-5 text-muted-foreground">{calendar.caveat}</p>
          )}
          {rsuGrants.length > 0 && (
            <p className="mt-3 rounded-lg border border-app-orange/30 bg-app-orange/10 px-3 py-2.5 text-xs leading-5 text-foreground">
              {foreignAssetNote(planning.fyYear)}
            </p>
          )}
        </>
      ) : (
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          The filing calendar covers AY 2026-27 (FY 2025-26) onward.
        </p>
      )}
    </motion.section>
  )
}

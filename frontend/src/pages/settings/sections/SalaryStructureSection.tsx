/**
 * Salary Structure section -- FY salary grid, RSU grants, and growth assumptions.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Banknote } from 'lucide-react'

import {
  selectDisplayCurrency,
  selectFiscalYearStartMonth,
  usePreferencesStore,
} from '@/store/preferencesStore'
import type { GrowthAssumptions, RsuGrant, SalaryComponents } from '@/types/salary'
import { DEFAULT_SALARY_COMPONENTS } from '@/types/salary'
import { salaryCashEarnings } from '@/lib/salaryCompensation'

import { Section } from '../sectionPrimitives'
import { GrowthAssumptionsForm } from './salary/GrowthAssumptionsForm'
import { RsuGrants } from './salary/RsuGrants'
import { SalaryFieldsGrid } from './salary/SalaryFieldsGrid'
import { currentFYLabel, nextFY, parseBareStartYear } from './salary/fyHelpers'
import { useRsuGrants } from './salary/useRsuGrants'

interface SalaryStructureSectionProps {
  index: number
  localSalaryStructure: Record<string, SalaryComponents>
  updateSalaryStructure: (structure: Record<string, SalaryComponents>) => void
  localRsuGrants: RsuGrant[]
  updateRsuGrants: (grants: RsuGrant[]) => void
  localGrowthAssumptions: GrowthAssumptions
  updateGrowthAssumptions: (assumptions: GrowthAssumptions) => void
  defaultCollapsed?: boolean
  /** Set by a link to /settings#rsu-grants. */
  scrollToRsuGrants?: boolean
}

export default function SalaryStructureSection({
  index,
  localSalaryStructure,
  updateSalaryStructure,
  localRsuGrants,
  updateRsuGrants,
  localGrowthAssumptions,
  updateGrowthAssumptions,
  defaultCollapsed = true,
  scrollToRsuGrants = false,
}: Readonly<SalaryStructureSectionProps>) {
  // The user's own FY boundary, not a hardcoded April: a non-April user was
  // shown (and saved) salary under a different FY key than the tax engine reads.
  const fyStartMonth = usePreferencesStore(selectFiscalYearStartMonth)
  const fyKeys = useMemo(
    () =>
      Object.keys(localSalaryStructure).sort(
        (a, b) => parseBareStartYear(a) - parseBareStartYear(b),
      ),
    [localSalaryStructure],
  )
  // The structure arrives after mount on a revisit (the draft seeds in an
  // effect), so only an explicit pick is stored and the default is derived.
  const [pickedFY, setPickedFY] = useState<string | null>(null)
  const currentFY = currentFYLabel(fyStartMonth)
  const defaultFY = fyKeys.includes(currentFY) ? currentFY : fyKeys[0] ?? currentFY
  const selectedFY = pickedFY !== null && fyKeys.includes(pickedFY) ? pickedFY : defaultFY

  const currentSalary = useMemo<SalaryComponents>(
    () => localSalaryStructure[selectedFY] ?? { ...DEFAULT_SALARY_COMPONENTS },
    [localSalaryStructure, selectedFY],
  )

  const updateField = useCallback(
    (field: keyof SalaryComponents, raw: string) => {
      const value = raw === '' ? 0 : Number(raw)
      if (Number.isNaN(value)) return
      const updated = { ...localSalaryStructure }
      const isNullableField = field === 'hra_annual'
      const fieldValue = isNullableField && raw === '' ? null : value
      updated[selectedFY] = {
        ...(updated[selectedFY] ?? { ...DEFAULT_SALARY_COMPONENTS }),
        [field]: fieldValue,
      }
      updateSalaryStructure(updated)
    },
    [localSalaryStructure, selectedFY, updateSalaryStructure],
  )

  const addFY = useCallback(() => {
    const next = fyKeys.length > 0 ? nextFY(fyKeys[fyKeys.length - 1]) : currentFYLabel(fyStartMonth)
    if (localSalaryStructure[next]) return
    const lastSalary =
      fyKeys.length > 0 ? localSalaryStructure[fyKeys[fyKeys.length - 1]] : undefined
    updateSalaryStructure({
      ...localSalaryStructure,
      [next]: lastSalary ? { ...lastSalary } : { ...DEFAULT_SALARY_COMPONENTS },
    })
    setPickedFY(next)
  }, [fyKeys, fyStartMonth, localSalaryStructure, updateSalaryStructure])

  const goNext = useCallback(() => {
    const idx = fyKeys.indexOf(selectedFY)
    if (idx < fyKeys.length - 1) setPickedFY(fyKeys[idx + 1])
  }, [fyKeys, selectedFY])

  const goPrev = useCallback(() => {
    const idx = fyKeys.indexOf(selectedFY)
    if (idx > 0) setPickedFY(fyKeys[idx - 1])
  }, [fyKeys, selectedFY])

  const cashEarnings = useMemo(() => salaryCashEarnings(currentSalary), [currentSalary])

  const displayCurrency = usePreferencesStore(selectDisplayCurrency)
  const {
    fetchingPriceFor,
    fetchingVestPricesFor,
    priceStatusByGrant,
    addGrant,
    removeGrant,
    updateGrant,
    addVesting,
    updateVesting,
    removeVesting,
    sortGrantVestings,
    fetchStockPrice,
    fetchVestPrices,
  } = useRsuGrants(localRsuGrants, updateRsuGrants, displayCurrency)

  const updateGrowth = useCallback(
    (field: keyof GrowthAssumptions, raw: string | boolean) => {
      if (field === 'bonus_mode') {
        if (raw !== '' && raw !== 'recurring' && raw !== 'one_time') return
        updateGrowthAssumptions({ ...localGrowthAssumptions, bonus_mode: raw || null })
        return
      }
      let value: number | boolean
      if (typeof raw === 'boolean') {
        value = raw
      } else {
        value = raw === '' ? 0 : Number(raw)
        if (Number.isNaN(value)) return
        // The API accepts a whole number of years from 1 to 5.
        if (field === 'projection_years') value = Math.min(5, Math.max(0, Math.trunc(value)))
      }
      updateGrowthAssumptions({ ...localGrowthAssumptions, [field]: value })
    },
    [localGrowthAssumptions, updateGrowthAssumptions],
  )

  const fyIdx = fyKeys.indexOf(selectedFY)

  const rsuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!scrollToRsuGrants) return
    // The layout scrolls a new page to its top in its own effect, which runs after this one.
    const frame = requestAnimationFrame(() => rsuRef.current?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [scrollToRsuGrants])

  return (
    <Section
      index={index}
      icon={Banknote}
      title="Income & Salary Structure"
      description="Salary breakdown, RSU grants, and growth projections"
      defaultCollapsed={defaultCollapsed}
    >
      <SalaryFieldsGrid
        fyKeys={fyKeys}
        selectedFY={selectedFY}
        fyIdx={fyIdx}
        currentSalary={currentSalary}
        cashEarnings={cashEarnings}
        onPrev={goPrev}
        onNext={goNext}
        onAddFY={addFY}
        onUpdateField={updateField}
      />

      <div className="border-t border-border" />

      <div ref={rsuRef} id="rsu-grants" className="scroll-mt-4">
        <RsuGrants
          grants={localRsuGrants}
          fetchingPriceFor={fetchingPriceFor}
          fetchingVestPricesFor={fetchingVestPricesFor}
          priceStatusByGrant={priceStatusByGrant}
          onAddGrant={addGrant}
          onRemoveGrant={removeGrant}
          onUpdateGrant={updateGrant}
          onAddVesting={addVesting}
          onUpdateVesting={updateVesting}
          onRemoveVesting={removeVesting}
          onSortVestings={sortGrantVestings}
          // fetchStockPrice is async but catches its own failure (the user can
          // still type the price manually), so it never rejects; `void` adapts
          // it to the void-returning prop.
          onFetchStockPrice={(grant) => void fetchStockPrice(grant)}
          onFetchVestPrices={(grant) => void fetchVestPrices(grant)}
        />
      </div>

      <div className="border-t border-border" />

      <GrowthAssumptionsForm growth={localGrowthAssumptions} onUpdate={updateGrowth} />
    </Section>
  )
}

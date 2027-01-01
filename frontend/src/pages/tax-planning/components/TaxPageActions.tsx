import PeriodStepper from '@/components/shared/PeriodStepper'
import { Button } from '@/components/ui'
import { parseFYLabelStartYear } from '@/lib/dateUtils'
import { formatTaxYearLabel } from '@/lib/tax-config'

interface Props {
  isNewRegime: boolean
  setRegimeOverride: (regime: 'new' | 'old') => void
  newRegimeAvailable: boolean
  isCurrentFY: boolean
  showProjection: boolean
  setShowProjection: (show: boolean) => void
  selectedFY: string
  canGoBack: boolean
  canGoForward: boolean
  goToPreviousFY: () => void
  goToNextFY: () => void
  hasSalaryData: boolean
}

export default function TaxPageActions({
  isNewRegime,
  setRegimeOverride,
  newRegimeAvailable,
  isCurrentFY,
  showProjection,
  setShowProjection,
  selectedFY,
  canGoBack,
  canGoForward,
  goToPreviousFY,
  goToNextFY,
  hasSalaryData,
}: Readonly<Props>) {
  const fyStartYear = parseFYLabelStartYear(selectedFY)
  // Wraps instead of stacking, with the fiscal year first. On a phone both
  // switches use short words to share the second row, so this sticky toolbar
  // stays at two rows at most.
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
      <div className="pill-group min-w-0 grow text-foreground sm:grow-0">
        <PeriodStepper
          noun="FY"
          label={fyStartYear === null ? selectedFY || 'Select FY' : formatTaxYearLabel(fyStartYear)}
          onPrevious={canGoBack ? goToPreviousFY : undefined}
          onNext={canGoForward ? goToNextFY : undefined}
        />
      </div>

      {newRegimeAvailable && (
        <fieldset className="pill-group m-0 grid min-w-0 grid-cols-2">
          <legend className="sr-only">Tax regime</legend>
          <Button
            type="button"
            onClick={() => setRegimeOverride('new')}
            variant={isNewRegime ? 'selected' : 'ghost'}
            size="sm"
            aria-pressed={isNewRegime}
            className="px-3"
          >
            New<span className="sr-only sm:not-sr-only"> Regime</span>
          </Button>
          <Button
            type="button"
            onClick={() => setRegimeOverride('old')}
            variant={isNewRegime ? 'ghost' : 'selected'}
            size="sm"
            aria-pressed={!isNewRegime}
            className="px-3"
          >
            Old<span className="sr-only sm:not-sr-only"> Regime</span>
          </Button>
        </fieldset>
      )}

      {isCurrentFY && hasSalaryData && (
        <fieldset className="pill-group m-0 grid min-w-0 grid-cols-2">
          <legend className="sr-only">Calculation period</legend>
          <Button type="button" size="sm" variant={showProjection ? 'selected' : 'ghost'}
            aria-pressed={showProjection} onClick={() => setShowProjection(true)}
            className="px-3">
            <span className="sr-only sm:not-sr-only">Full-year estimate</span><span aria-hidden="true" className="sm:hidden">Full year</span>
          </Button>
          <Button type="button" size="sm" variant={showProjection ? 'ghost' : 'selected'}
            aria-pressed={!showProjection} onClick={() => setShowProjection(false)}
            className="px-3">
            <span className="sr-only sm:not-sr-only">Income received</span><span aria-hidden="true" className="sm:hidden">Received</span>
          </Button>
        </fieldset>
      )}
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { Save, RotateCcw } from 'lucide-react'
import { useLocation } from 'react-router'
import PageErrorState from '@/components/shared/PageErrorState'
import { Button, PageContainer, PageHeader } from '@/components/ui'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { useSettingsState } from './useSettingsState'
import FloatingSaveBar from './FloatingSaveBar'
import { GroupHeader } from './sectionPrimitives'
import { isSpendingSplitValid, spendingSplitMessage, spendingSplitTotal } from './spendingSplit'
import DisplayPreferencesSection from './sections/DisplayPreferencesSection'
import NotificationsSection from './sections/NotificationsSection'
import DashboardWidgetsSection from './sections/DashboardWidgetsSection'
import AIAssistantSection from './sections/AIAssistantSection'
import FinancialSettingsSection from './sections/FinancialSettingsSection'
import SalaryStructureSection from './sections/SalaryStructureSection'
import AccountClassificationsSection from './sections/AccountClassificationsSection'
import ExpenseCategoriesSection from './sections/ExpenseCategoriesSection'
import IncomeClassificationSection from './sections/IncomeClassificationSection'
import CategorizationRulesSection from './sections/CategorizationRulesSection'
import InvestmentMappingsSection from './sections/InvestmentMappingsSection'
import AdvancedSection from './sections/AdvancedSection'
import UploadTokensSection from './sections/UploadTokensSection'

/** Gap left above a section that a link scrolled to (px). */
const LINK_SCROLL_GAP = 16

/** Scrolls by layout position: on arrival the cards are still sliding, so where they are drawn is not where they end. */
function scrollToSection(id: string) {
  const main = document.getElementById('main-content')
  let element = document.getElementById(id)
  if (!main || !element) return
  let top = 0
  while (element && element !== main) {
    top += element.offsetTop
    element = element.offsetParent as HTMLElement | null
  }
  main.scrollTo({ top: top - LINK_SCROLL_GAP })
}

export default function SettingsPage() {
  const { hash } = useLocation()
  const s = useSettingsState()
  const isPending = s.isSaving || s.isResetting || s.applyingRules
  const isReady = !s.isLoading && !s.loadError && s.localPrefs !== null
  const scrolledTo = useRef('')

  // A link such as /settings#rsu-grants lands on its section, once. Wait for the
  // page and its draft: half the sections render with the draft and would push the
  // linked one down again. A reset seeds a new draft, which is not a new visit.
  useEffect(() => {
    if (!isReady || !hash || scrolledTo.current === hash) return
    // The layout scrolls a new page to its top in its own effect, which runs after this one.
    const frame = requestAnimationFrame(() => {
      scrolledTo.current = hash
      scrollToSection(hash.slice(1))
    })
    return () => cancelAnimationFrame(frame)
  }, [isReady, hash])

  const splitTotal = s.localPrefs ? spendingSplitTotal(s.localPrefs) : 100
  const splitBlocked = !isSpendingSplitValid(splitTotal)
  const saveActionLabel = s.saveError ? 'Retry save' : 'Save changes'
  const saveLabel = s.isSaving ? 'Saving changes...' : saveActionLabel
  const unsavedLabel = s.saveError ? 'Save incomplete' : 'Unsaved changes'

  // Drag handlers (thin wrappers that update hook state)
  const handleDragStart = (item: string) => {
    if (isPending) return
    s.setDraggedItem(item)
    s.setDragType('account')
  }
  const handleDragEnd = () => {
    s.setDraggedItem(null)
    s.setDragType(null)
  }
  const handleDropOnCategory = (category: string) => {
    if (isPending) return
    const item = s.draggedItem
    if (item && s.dragType === 'account') {
      s.setClassifications((prev) => ({ ...prev, [item]: category }))
      s.setHasChanges(true)
    }
    handleDragEnd()
  }
  // Keyboard/tap fallback for the drag-and-drop classifier.
  const handleAssignAccount = (account: string, category: string) => {
    if (isPending) return
    s.setClassifications((prev) => ({ ...prev, [account]: category }))
    s.setHasChanges(true)
  }

  // Loading skeleton
  if (s.isLoading) {
    return (
      <PageContainer className="space-y-tile">
        <PageHeader title="Settings" subtitle="Configure your financial preferences" />
        <div role="status" aria-live="polite" aria-label="Loading settings" className="space-y-3">
          {['skeleton-1', 'skeleton-2', 'skeleton-3', 'skeleton-4'].map((id) => (
            <div
              key={id}
              className="ledger-panel h-20 animate-pulse opacity-30"
              aria-hidden="true"
            />
          ))}
        </div>
      </PageContainer>
    )
  }

  if (s.loadError) {
    return (
      <PageErrorState
        title="Settings"
        subtitle="Configure your financial preferences"
        message="Your existing settings were not changed. Check your connection and try again."
        onRetry={() => void s.retrySettings()}
      />
    )
  }

  let sectionIndex = 0

  let statusMessage = 'Save changes when you are ready to apply your preferences.'
  if (s.isSaving) {
    statusMessage = 'Saving settings and refreshing your financial views...'
  } else if (s.isResetting) {
    statusMessage = 'Resetting preferences...'
  } else if (splitBlocked) {
    statusMessage = `Spending Rule: ${spendingSplitMessage(splitTotal)} before you can save.`
  } else if (s.savedAt && !s.hasChanges) {
    statusMessage = `Saved at ${s.savedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  }
  // Disabled buttons drop out of the tab order, so name the reason on them too.
  const saveBlockedBy = splitBlocked ? 'settings-status' : undefined

  return (
    <PageContainer className="space-y-tile">
        {/* Page Header */}
        <PageHeader
          title="Settings"
          subtitle="Configure your financial preferences"
          action={
            <div className="flex flex-wrap items-center gap-3">
              {s.hasChanges && !isPending && (
                <span className="flex items-center gap-1.5 text-sm text-app-yellow">
                  <span className="w-2 h-2 rounded-full bg-app-yellow animate-pulse" /> Unsaved
                </span>
              )}
              <Button
                id="reset-settings"
                type="button"
                variant="secondary"
                onClick={() => s.setShowResetConfirm(true)}
                disabled={isPending}
                isLoading={s.isResetting}
                icon={<RotateCcw className="h-4 w-4" />}
                aria-label="Reset settings"
              >
                <span className="hidden sm:inline">Reset</span>
              </Button>
              <Button
                id="save-settings"
                type="button"
                // handleSave/handleReset/handleApplyRules are async but each
                // wraps its body in try/catch with a sonner toast on failure,
                // so they never reject; `void` adapts them to void-returning
                // handler props without swallowing an unreported error.
                onClick={() => void s.handleSave()}
                disabled={!s.hasChanges || isPending || splitBlocked}
                isLoading={s.isSaving}
                aria-busy={s.isSaving}
                aria-describedby={saveBlockedBy}
                icon={<Save className="h-4 w-4" />}
              >
                <span>{saveLabel}</span>
              </Button>
            </div>
          }
        />

        <output
          id="settings-status"
          aria-live="polite"
          className={`block text-sm ${splitBlocked ? 'text-app-red' : 'text-muted-foreground'}`}
        >
          {statusMessage}
        </output>

        {s.saveError && (
          <div role="alert" className="rounded-lg border border-app-red/25 bg-app-red/5 px-4 py-3">
            <p className="text-sm font-medium text-app-red">Changes need attention</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{s.saveError}</p>
          </div>
        )}

        <fieldset disabled={isPending} aria-busy={isPending} className="min-w-0 space-y-tile border-0 p-0">
        <legend className="sr-only">Settings preferences</legend>
        {/* Group: Money Setup -- keep the primary financial controls open and secondary details compact */}
        <GroupHeader>Money Setup</GroupHeader>

        {s.localPrefs && (
          <FinancialSettingsSection
            index={sectionIndex++}
            localPrefs={s.localPrefs}
            updateLocalPref={s.updateLocalPref}
            defaultCollapsed={false}
          />
        )}

        <SalaryStructureSection
          index={sectionIndex++}
          localSalaryStructure={s.localSalaryStructure}
          updateSalaryStructure={s.updateSalaryStructure}
          localRsuGrants={s.localRsuGrants}
          updateRsuGrants={s.updateRsuGrants}
          localGrowthAssumptions={s.localGrowthAssumptions}
          updateGrowthAssumptions={s.updateGrowthAssumptions}
          defaultCollapsed={hash !== '#rsu-grants'}
        />

        {/* Group: Categories & Classification -- collapsed until the user needs detailed setup */}
        <GroupHeader>Categories &amp; Classification</GroupHeader>

        <AccountClassificationsSection
          index={sectionIndex++}
          unclassifiedAccounts={s.unclassifiedAccounts}
          accountsByCategory={s.accountsByCategory}
          balancesLoading={s.balancesLoading}
          balanceData={s.balanceData}
          dragType={s.dragType}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDropOnCategory={handleDropOnCategory}
          onAssignAccount={handleAssignAccount}
          defaultCollapsed
        />

        {s.localPrefs && (
          <ExpenseCategoriesSection
            index={sectionIndex++}
            allExpenseCategories={s.allExpenseCategories}
            localPrefs={s.localPrefs}
            fixedCategories={s.fixedCategories}
            updateLocalPref={s.updateLocalPref}
            defaultCollapsed
          />
        )}

        {s.localPrefs && (
          <IncomeClassificationSection
            index={sectionIndex++}
            allIncomeCategories={s.allIncomeCategories}
            localPrefs={s.localPrefs}
            incomeAudit={s.incomeAudit}
            applyIncomeSuggestions={s.applyIncomeSuggestions}
            removeIncomeKey={s.removeIncomeKey}
            setLocalPrefs={s.setLocalPrefs}
            setHasChanges={s.setHasChanges}
            defaultCollapsed
          />
        )}

        <CategorizationRulesSection
          index={sectionIndex++}
          rules={s.rules}
          onAddRule={s.addRule}
          onRemoveRule={s.removeRule}
          onUpdateRule={s.updateRule}
          onApplyRules={() => void s.handleApplyRules()}
          applying={s.applyingRules}
        />

        {s.localPrefs && (
          <InvestmentMappingsSection
            index={sectionIndex++}
            investmentAccounts={s.investmentAccounts}
            unmappedInvestmentAccounts={s.unmappedInvestmentAccounts}
            localPrefs={s.localPrefs}
            updateLocalPref={s.updateLocalPref}
          />
        )}

        {/* Group: Profile & Display -- personalization, collapsed by default */}
        <GroupHeader>Profile &amp; Display</GroupHeader>

        {s.localPrefs && (
          <DisplayPreferencesSection
            index={sectionIndex++}
            localPrefs={s.localPrefs}
            updateLocalPref={s.updateLocalPref}
          />
        )}

        {s.localPrefs && (
          <NotificationsSection
            index={sectionIndex++}
            localPrefs={s.localPrefs}
            updateLocalPref={s.updateLocalPref}
          />
        )}

        <DashboardWidgetsSection
          index={sectionIndex++}
          visibleWidgets={s.visibleWidgets}
          setVisibleWidgets={s.setVisibleWidgets}
        />

        <AIAssistantSection index={sectionIndex++} />

        {/* Group: Advanced -- rare/power-user config, collapsed by default */}
        <GroupHeader>Advanced</GroupHeader>

        {s.localPrefs && (
          <AdvancedSection
            index={sectionIndex++}
            localPrefs={s.localPrefs}
            accounts={s.accounts}
            creditCardAccounts={s.creditCardAccounts}
            excludedAccounts={s.excludedAccounts}
            closedAccounts={s.closedAccounts}
            updateLocalPref={s.updateLocalPref}
          />
        )}

        <UploadTokensSection index={sectionIndex} />
        </fieldset>

        <ConfirmDialog
          open={s.showResetConfirm}
          onOpenChange={s.setShowResetConfirm}
          title="Reset All Settings"
          description="This will reset all your preferences to their default values. Account classifications will not be affected. This action cannot be undone."
          confirmLabel="Reset to Defaults"
          cancelLabel="Cancel"
          variant="warning"
          onConfirm={s.handleReset}
        />

        <FloatingSaveBar
          visible={s.hasChanges}
          status={s.isSaving ? 'Saving changes' : unsavedLabel}
          label={saveLabel}
          saving={s.isSaving}
          disabled={isPending || splitBlocked}
          describedBy={saveBlockedBy}
          onSave={() => void s.handleSave()}
        />
    </PageContainer>
  )
}

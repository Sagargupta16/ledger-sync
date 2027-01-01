import { Download, Globe, RefreshCw, Settings2 } from 'lucide-react'
import { toast } from 'sonner'

import EmptyState from '@/components/shared/EmptyState'
import { PageSkeleton } from '@/components/shared/LoadingSkeleton'
import PageErrorState from '@/components/shared/PageErrorState'
import PageNotice from '@/components/shared/PageNotice'
import { Button, HeaderLink, PageContainer, PageHeader, StickyToolbar } from '@/components/ui'
import { ROUTES } from '@/constants'

import EventsPanel from './components/EventsPanel'
import FastDsCard from './components/FastDsCard'
import LotLedgerTable from './components/LotLedgerTable'
import ScheduleFaSection from './components/ScheduleFaSection'
import YearPicker from './components/YearPicker'
import { COMPUTATION_NOTE } from './foreignAssetsLabels'
import { downloadScheduleFaCsv } from './scheduleFaCsv'
import { useForeignAssets } from './useForeignAssets'

const TITLE = 'Foreign Assets'
const SUBTITLE =
  'Schedule FA worksheet for RSU shares of a foreign employer: lots, peak and closing values per calendar year, and the FAST-DS 2026 check.'

const settingsLink = (
  <HeaderLink to={`${ROUTES.SETTINGS}#rsu-grants`} icon={Settings2} label="RSU grants" />
)
const phoneSettingsLink = (
  <HeaderLink to={`${ROUTES.SETTINGS}#rsu-grants`} icon={Settings2} label="RSU grants" phoneOnly />
)

export default function ForeignAssetsPage() {
  const model = useForeignAssets()
  const { lots, schedule, fastDs } = model
  const refreshing = lots.isFetching || schedule.isFetching || fastDs.isFetching
  // Market data is cached for the session, so a partial report stays partial until refetched.
  const refreshMarketData = async () => {
    const reads = await Promise.all([lots.refetch(), schedule.refetch(), fastDs.refetch()])
    if (reads.every((read) => read.isSuccess)) toast.success('Market data updated just now.')
    else toast.error('Some market data did not refresh. Try again.')
  }
  // The FAST-DS declaration leads the page only while it can still be made.
  const fastDsOpen = (fastDs.data?.days_left ?? -1) >= 0

  if (lots.isError && !lots.data) {
    return (
      <PageErrorState
        title={TITLE}
        subtitle={SUBTITLE}
        message="We couldn't load your RSU lots. Your saved records are unchanged. Try again."
        onRetry={() => void lots.refetch()}
        action={settingsLink}
      />
    )
  }

  const report = schedule.data
  return (
    <PageContainer>
      {/* The year toolbar takes the title's row from xl; the lot ledger card links to the same settings. */}
      <PageHeader title={TITLE} subtitle={SUBTITLE} action={model.hasLots ? phoneSettingsLink : settingsLink} />

      {model.hasLots && (
        <StickyToolbar inline label="Schedule FA year and export" className="flex flex-wrap items-center gap-3">
          <YearPicker
            years={model.years}
            year={model.year}
            currentYear={lots.data?.current_year ?? 0}
            onChange={model.setYear}
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<Download className="size-4" aria-hidden="true" />}
            disabled={!report || schedule.isPlaceholderData}
            onClick={() => report && downloadScheduleFaCsv(report)}
          >
            Export CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className="size-4" aria-hidden="true" />}
            isLoading={refreshing}
            onClick={() => void refreshMarketData()}
          >
            Refresh market data
          </Button>
        </StickyToolbar>
      )}

      {lots.isLoading && <PageSkeleton />}

      {lots.isSuccess && !model.hasLots && (
        <EmptyState
          icon={Globe}
          title="No vested RSU lots yet"
          description="Add your RSU grants and vest dates in Settings, under Income and Salary Structure. Each vest that has happened becomes a lot here."
          actionLabel="Open Settings"
          actionHref={`${ROUTES.SETTINGS}#rsu-grants`}
        />
      )}

      {model.hasLots && lots.data && (
        <div className="space-y-tile">
          <PageNotice
            tone="info"
            detail={`For AY 2026-27 that is 2025, under the Income-tax Act 1961. ${COMPUTATION_NOTE}`}
          >
            Schedule FA covers the calendar year (1 Jan to 31 Dec), not the financial year
          </PageNotice>
          {lots.data.warnings.map((warning, index) => (
            <PageNotice key={`${index}-${warning}`} tone="warning">{warning}</PageNotice>
          ))}
          {fastDsOpen && <FastDsCard query={fastDs} />}
          <ScheduleFaSection query={schedule} year={model.year} />
          <LotLedgerTable lots={lots.data.lots} />
          <EventsPanel ledger={lots.data} readOnly={model.isDemoMode} />
          {!fastDsOpen && <FastDsCard query={fastDs} />}
        </div>
      )}
    </PageContainer>
  )
}

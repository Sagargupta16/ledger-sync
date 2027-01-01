import { Link } from 'react-router'

import CardCyclesPanel from '@/components/analytics/CardCyclesPanel'
import PageErrorState from '@/components/shared/PageErrorState'
import RefreshFailedNotice from '@/components/shared/RefreshFailedNotice'
import { PageContainer, PageHeader, StickyToolbar } from '@/components/ui'

import BillCalendarGrid from './components/BillCalendarGrid'
import BillMonthNavigator from './components/BillMonthNavigator'
import BillSummaryGrid from './components/BillSummaryGrid'
import SelectedDayPanel from './components/SelectedDayPanel'
import { formatMonthYear } from './billUtils'
import { useBillCalendar } from './useBillCalendar'

const PAGE_TITLE = 'Bill Calendar'
const PAGE_SUBTITLE = 'Upcoming expected payments and card due dates in a monthly calendar view'

export default function BillCalendarPage() {
  const calendar = useBillCalendar()

  if (calendar.isError) {
    return (
      <PageErrorState
        title={PAGE_TITLE}
        subtitle={PAGE_SUBTITLE}
        message="We could not load your recurring transactions. Check your connection and try again."
        onRetry={calendar.retry}
      />
    )
  }

  return (
    <PageContainer className="space-y-tile">
      {/* The month switch pins only while its calendar is on screen: card statements do not follow it. */}
      <div className="space-y-tile xl:has-[>[data-inline]]:flex xl:has-[>[data-inline]]:flex-col">
        <PageHeader title={PAGE_TITLE} subtitle={PAGE_SUBTITLE} />
        <StickyToolbar inline label="Calendar month">
          <BillMonthNavigator
            viewYear={calendar.viewYear}
            viewMonth={calendar.viewMonth}
            isCurrentViewToday={calendar.isCurrentViewToday}
            onPreviousMonth={calendar.goToPrevMonth}
            onNextMonth={calendar.goToNextMonth}
            onToday={calendar.goToToday}
          />
        </StickyToolbar>
        {calendar.refreshFailed && <RefreshFailedNotice onRetry={calendar.retry} />}
        <BillSummaryGrid
          summary={calendar.summary}
          isLoading={calendar.isLoading}
          monthLabel={calendar.isCurrentViewToday ? 'This Month' : `in ${formatMonthYear(calendar.viewYear, calendar.viewMonth)}`}
        />
        {calendar.unscheduledBills.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Awaiting a due date: {calendar.unscheduledBills.map((bill) => bill.name).join(', ')}.{' '}
            These bills are not included in the calendar total.{' '}
            <Link className="text-primary underline underline-offset-4" to="/subscriptions">
              Review recurring items
            </Link>
          </p>
        )}
        <BillCalendarGrid
          now={calendar.now}
          viewYear={calendar.viewYear}
          viewMonth={calendar.viewMonth}
          selectedDay={calendar.selectedDay}
          billMap={calendar.billMap}
          calendarGrid={calendar.calendarGrid}
          maxBillAmount={calendar.summary.maxBillAmount}
          isLoading={calendar.isLoading}
          hasAnyData={calendar.hasAnyData}
          isCurrentViewToday={calendar.isCurrentViewToday}
          onSelectDay={calendar.setSelectedDay}
        />
        <SelectedDayPanel
          viewYear={calendar.viewYear}
          viewMonth={calendar.viewMonth}
          selectedDay={calendar.selectedDay}
          bills={calendar.selectedDayBills}
          onClose={() => calendar.setSelectedDay(null)}
        />
      </div>
      <CardCyclesPanel />
    </PageContainer>
  )
}

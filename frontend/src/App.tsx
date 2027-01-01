import { lazy, Suspense, useDeferredValue, useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router'

import { QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'

import { queryClient } from '@/lib/queryClient'
import { ROUTES } from '@/constants'
import AppLayout from '@/components/layout/AppLayout'
import { PAGE_TITLES } from '@/components/layout/pageTitles'
import { Spinner } from '@/components/ui'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { ChunkErrorBoundary } from '@/components/shared/ChunkErrorBoundary'
import { PreferencesProvider } from '@/components/shared/PreferencesProvider'
import { ProtectedRoute } from '@/components/shared/ProtectedRoute'
import { useAuthStore } from '@/store/authStore'
import { useDemoStore } from '@/store/demoStore'
import { useMotionStore } from '@/store/motionStore'
import { useThemeStore } from '@/store/themeStore'
import { useAuthInit } from '@/hooks/api/useAuth'

// Eagerly loaded -- core pages the user hits immediately
import HomePage from '@/pages/home/HomePage'
import DashboardPage from '@/pages/DashboardPage'
import OAuthCallbackPage from '@/pages/OAuthCallbackPage'
import DemoEntryPage from '@/pages/DemoEntryPage'

// Lazy-loaded pages are prefetched when a navigation link is focused or hovered.
const pageImports = {
  UploadSyncPage: () => import('@/pages/upload-sync/UploadSyncPage'),
  TransactionsPage: () => import('@/pages/TransactionsPage'),
  InvestmentAnalyticsPage: () => import('@/pages/investment-analytics/InvestmentAnalyticsPage'),
  MutualFundProjectionPage: () => import('@/pages/mutual-fund-projection/MutualFundProjectionPage'),
  ReturnsAnalysisPage: () => import('@/pages/returns-analysis/ReturnsAnalysisPage'),
  TaxPlanningPage: () => import('@/pages/tax-planning/TaxPlanningPage'),
  GSTAnalysisPage: () => import('@/pages/gst-analysis/GSTAnalysisPage'),
  ForeignAssetsPage: () => import('@/pages/foreign-assets/ForeignAssetsPage'),
  AisImportPage: () => import('@/pages/ais-import/AisImportPage'),
  NetWorthPage: () => import('@/pages/net-worth/NetWorthPage'),
  SpendingAnalysisPage: () => import('@/pages/spending-analysis/SpendingAnalysisPage'),
  MerchantIntelligencePage: () =>
    import('@/pages/merchant-intelligence/MerchantIntelligencePage'),
  IncomeAnalysisPage: () => import('@/pages/income-analysis/IncomeAnalysisPage'),
  IncomeExpenseFlowPage: () => import('@/pages/income-expense-flow/IncomeExpenseFlowPage'),
  TrendsForecastsPage: () => import('@/pages/trends-forecasts/TrendsForecastsPage'),
  ComparisonPage: () => import('@/pages/comparison/ComparisonPage'),
  BudgetPage: () => import('@/pages/budget/BudgetPage'),
  YearInReviewPage: () => import('@/pages/year-in-review/YearInReviewPage'),
  AiCanvasPage: () => import('@/pages/ai-canvas/AiCanvasPage'),
  SettingsPage: () => import('@/pages/settings/SettingsPage'),
  AnomalyReviewPage: () => import('@/pages/AnomalyReviewPage'),
  ReviewQueuePage: () => import('@/pages/review-queue/ReviewQueuePage'),
  DataHealthPage: () => import('@/pages/data-health/DataHealthPage'),
  GoalsPage: () => import('@/pages/goals/GoalsPage'),
  SubscriptionTrackerPage: () => import('@/pages/subscription-tracker/SubscriptionTrackerPage'),
  BillCalendarPage: () => import('@/pages/bill-calendar/BillCalendarPage'),
  FIRECalculatorPage: () => import('@/pages/fire-calculator/FIRECalculatorPage'),
  MorePage: () => import('@/pages/MorePage'),
  AdminPage: () => import('@/pages/admin/AdminPage'),
}

const UploadSyncPage = lazy(pageImports.UploadSyncPage)
const TransactionsPage = lazy(pageImports.TransactionsPage)
const InvestmentAnalyticsPage = lazy(pageImports.InvestmentAnalyticsPage)
const MutualFundProjectionPage = lazy(pageImports.MutualFundProjectionPage)
const ReturnsAnalysisPage = lazy(pageImports.ReturnsAnalysisPage)
const TaxPlanningPage = lazy(pageImports.TaxPlanningPage)
const GSTAnalysisPage = lazy(pageImports.GSTAnalysisPage)
const ForeignAssetsPage = lazy(pageImports.ForeignAssetsPage)
const AisImportPage = lazy(pageImports.AisImportPage)
const NetWorthPage = lazy(pageImports.NetWorthPage)
const SpendingAnalysisPage = lazy(pageImports.SpendingAnalysisPage)
const MerchantIntelligencePage = lazy(pageImports.MerchantIntelligencePage)
const IncomeAnalysisPage = lazy(pageImports.IncomeAnalysisPage)
const IncomeExpenseFlowPage = lazy(pageImports.IncomeExpenseFlowPage)
const TrendsForecastsPage = lazy(pageImports.TrendsForecastsPage)
const ComparisonPage = lazy(pageImports.ComparisonPage)
const BudgetPage = lazy(pageImports.BudgetPage)
const YearInReviewPage = lazy(pageImports.YearInReviewPage)
const AiCanvasPage = lazy(pageImports.AiCanvasPage)
const SettingsPage = lazy(pageImports.SettingsPage)
const AnomalyReviewPage = lazy(pageImports.AnomalyReviewPage)
const ReviewQueuePage = lazy(pageImports.ReviewQueuePage)
const DataHealthPage = lazy(pageImports.DataHealthPage)
const GoalsPage = lazy(pageImports.GoalsPage)
const SubscriptionTrackerPage = lazy(pageImports.SubscriptionTrackerPage)
const BillCalendarPage = lazy(pageImports.BillCalendarPage)
const FIRECalculatorPage = lazy(pageImports.FIRECalculatorPage)
const MorePage = lazy(pageImports.MorePage)
const AdminPage = lazy(pageImports.AdminPage)

const routeLoaders = new Map<string, () => Promise<unknown>>([
  [ROUTES.UPLOAD, pageImports.UploadSyncPage],
  [ROUTES.TRANSACTIONS, pageImports.TransactionsPage],
  [ROUTES.INVESTMENT_ANALYTICS, pageImports.InvestmentAnalyticsPage],
  [ROUTES.MUTUAL_FUND_PROJECTION, pageImports.MutualFundProjectionPage],
  [ROUTES.RETURNS_ANALYSIS, pageImports.ReturnsAnalysisPage],
  [ROUTES.TAX_PLANNING, pageImports.TaxPlanningPage],
  [ROUTES.GST_ANALYSIS, pageImports.GSTAnalysisPage],
  [ROUTES.FOREIGN_ASSETS, pageImports.ForeignAssetsPage],
  [ROUTES.AIS_IMPORT, pageImports.AisImportPage],
  [ROUTES.NET_WORTH, pageImports.NetWorthPage],
  [ROUTES.SPENDING_ANALYSIS, pageImports.SpendingAnalysisPage],
  [ROUTES.MERCHANT_INTELLIGENCE, pageImports.MerchantIntelligencePage],
  [ROUTES.INCOME_ANALYSIS, pageImports.IncomeAnalysisPage],
  [ROUTES.INCOME_EXPENSE_FLOW, pageImports.IncomeExpenseFlowPage],
  [ROUTES.TRENDS_FORECASTS, pageImports.TrendsForecastsPage],
  [ROUTES.COMPARISON, pageImports.ComparisonPage],
  [ROUTES.BUDGETS, pageImports.BudgetPage],
  [ROUTES.YEAR_IN_REVIEW, pageImports.YearInReviewPage],
  [ROUTES.AI_CANVAS, pageImports.AiCanvasPage],
  [ROUTES.SETTINGS, pageImports.SettingsPage],
  [ROUTES.ANOMALIES, pageImports.AnomalyReviewPage],
  [ROUTES.REVIEW_QUEUE, pageImports.ReviewQueuePage],
  [ROUTES.DATA_HEALTH, pageImports.DataHealthPage],
  [ROUTES.GOALS, pageImports.GoalsPage],
  [ROUTES.SUBSCRIPTIONS, pageImports.SubscriptionTrackerPage],
  [ROUTES.BILL_CALENDAR, pageImports.BillCalendarPage],
  [ROUTES.FIRE_CALCULATOR, pageImports.FIRECalculatorPage],
  [ROUTES.MORE, pageImports.MorePage],
  [ROUTES.ADMIN, pageImports.AdminPage],
])

/**
 * Minimal Suspense fallback -- only shows after 150ms delay
 * so fast chunk loads produce zero visible flash.
 */
function PageLoader() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 150)
    return () => clearTimeout(timer)
  }, [])

  if (!show) return null

  return (
    <div className="flex items-center justify-center min-h-[50vh]" aria-label="Loading page">
      <Spinner />
    </div>
  )
}

/**
 * Converts an absolute route path (e.g. "/dashboard") to a relative path
 * suitable for nested <Route> elements (e.g. "dashboard").
 */
function toRelativePath(absolutePath: string): string {
  return absolutePath.startsWith('/') ? absolutePath.slice(1) : absolutePath
}

// Simple 404 page shown for unmatched routes
function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <section className="ledger-panel w-full max-w-md p-6 text-center sm:p-10">
        {/* 404, with a rupee coin for the zero */}
        <p className="ink-surface mx-auto flex w-fit items-center gap-3 rounded-full px-8 py-4 text-6xl font-semibold text-foreground">
          <span className="sr-only">404</span>
          <span aria-hidden="true">4</span>
          <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-primary text-3xl text-primary-foreground">₹</span>
          <span aria-hidden="true">4</span>
        </p>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-text-tertiary">
          This page does not exist, or it has moved.
        </p>
        <Link
          to={ROUTES.DASHBOARD}
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full border border-primary bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:border-app-blue-vibrant hover:bg-app-blue-vibrant focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          Return to dashboard
        </Link>
      </section>
    </div>
  )
}

// Re-applies the resolved theme on store mount. The initial theme is already
// applied pre-paint by the inline script in index.html; modes are now just
// dark/light (new users default to the OS preference at load time), so there
// is no live OS watcher anymore.
function ThemeWatcher() {
  const syncResolved = useThemeStore((s) => s.syncResolved)

  useEffect(() => {
    syncResolved()
  }, [syncResolved])

  return null
}

function MotionWatcher() {
  const syncMode = useMotionStore((state) => state.syncMode)

  useEffect(() => {
    syncMode()
  }, [syncMode])

  return null
}

// Auth initializer component
function AuthInitializer({ children }: Readonly<{ children: React.ReactNode }>) {
  // useAuthInit verifies the token with the server and sets loading to false when done.
  // This replaces the arbitrary setTimeout approach.
  useAuthInit()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isLoading = useAuthStore((state) => state.isLoading)

  useEffect(() => {
    if (!isAuthenticated || isLoading) return
    const prefetched = new Set<string>()
    const basePath = new URL(import.meta.env.BASE_URL, window.location.origin).pathname.replace(/\/$/, '')
    const prefetchLink = (event: Event) => {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('a[href]')
      if (!link) return
      const url = new URL(link.href)
      if (url.origin !== window.location.origin || !url.pathname.startsWith(`${basePath}/`)) return
      const path = url.pathname.slice(basePath.length).replace(/\/$/, '')
      const loader = routeLoaders.get(path)
      if (!loader || prefetched.has(path)) return
      prefetched.add(path)
      // Navigation still owns chunk-error feedback. A failed hint can retry.
      void loader().catch(() => { prefetched.delete(path) })
    }
    document.addEventListener('pointerover', prefetchLink)
    document.addEventListener('focusin', prefetchLink)
    document.addEventListener('touchstart', prefetchLink, { passive: true })
    return () => {
      document.removeEventListener('pointerover', prefetchLink)
      document.removeEventListener('focusin', prefetchLink)
      document.removeEventListener('touchstart', prefetchLink)
    }
  }, [isAuthenticated, isLoading])

  return <>{children}</>
}

function AuthenticatedLayout({ pendingTitle }: Readonly<{ pendingTitle?: string }>) {
  const userId = useAuthStore((state) => state.user?.id)
  const demo = useDemoStore((state) => state.isDemoMode)
  return (
    <ProtectedRoute>
      <AppLayout key={demo ? 'demo' : userId ?? 'anonymous'} pendingTitle={pendingTitle} />
    </ProtectedRoute>
  )
}

function AppRoutes() {
  const location = useLocation()
  const deferredLocation = useDeferredValue(location)
  // BrowserRouter keeps requested locations urgent so pending feedback can paint
  // while this deferred workspace waits for a destination chunk.
  // Public and authentication routes always switch immediately.
  const isPublicRoute = location.pathname === '/' || location.pathname === '/demo' || location.pathname.startsWith('/auth/')
  const visibleLocation = isPublicRoute ? location : deferredLocation
  const pendingTitle = location.pathname === visibleLocation.pathname
    ? undefined
    : PAGE_TITLES[location.pathname.toLowerCase().replace(/\/$/, '')] ?? 'Page'

  return (
    <Routes location={visibleLocation}>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/demo" element={<DemoEntryPage />} />
      <Route path="/auth/callback/:provider" element={<OAuthCallbackPage />} />

      {/* Protected routes with layout */}
      <Route
        path="/*"
        element={<AuthenticatedLayout pendingTitle={pendingTitle} />}
      >
        <Route path="home" element={<Navigate replace to={ROUTES.DASHBOARD} />} />
        <Route path={toRelativePath(ROUTES.DASHBOARD)} element={<DashboardPage />} />
        {/* Overview was folded into the Dashboard; old links and bookmarks still land. */}
        <Route path="overview" element={<Navigate replace to={ROUTES.DASHBOARD} />} />
        <Route path={toRelativePath(ROUTES.UPLOAD)} element={<UploadSyncPage />} />
        <Route path={toRelativePath(ROUTES.SETTINGS)} element={<SettingsPage />} />
        <Route path={toRelativePath(ROUTES.TRANSACTIONS)} element={<TransactionsPage />} />
        <Route path={toRelativePath(ROUTES.INVESTMENT_ANALYTICS)} element={<InvestmentAnalyticsPage />} />
        <Route path={toRelativePath(ROUTES.MUTUAL_FUND_PROJECTION)} element={<MutualFundProjectionPage />} />
        <Route path={toRelativePath(ROUTES.RETURNS_ANALYSIS)} element={<ReturnsAnalysisPage />} />
        <Route path={toRelativePath(ROUTES.TAX_PLANNING)} element={<TaxPlanningPage />} />
        <Route path={toRelativePath(ROUTES.GST_ANALYSIS)} element={<GSTAnalysisPage />} />
        <Route path={toRelativePath(ROUTES.FOREIGN_ASSETS)} element={<ForeignAssetsPage />} />
        <Route path={toRelativePath(ROUTES.AIS_IMPORT)} element={<AisImportPage />} />
        <Route path={toRelativePath(ROUTES.NET_WORTH)} element={<NetWorthPage />} />
        <Route path={toRelativePath(ROUTES.SPENDING_ANALYSIS)} element={<SpendingAnalysisPage />} />
        <Route path={toRelativePath(ROUTES.MERCHANT_INTELLIGENCE)} element={<MerchantIntelligencePage />} />
        <Route path={toRelativePath(ROUTES.INCOME_ANALYSIS)} element={<IncomeAnalysisPage />} />
        <Route path={toRelativePath(ROUTES.INCOME_EXPENSE_FLOW)} element={<IncomeExpenseFlowPage />} />
        <Route path={toRelativePath(ROUTES.TRENDS_FORECASTS)} element={<TrendsForecastsPage />} />
        <Route path={toRelativePath(ROUTES.COMPARISON)} element={<ComparisonPage />} />
        <Route path={toRelativePath(ROUTES.BUDGETS)} element={<BudgetPage />} />
        <Route path={toRelativePath(ROUTES.YEAR_IN_REVIEW)} element={<YearInReviewPage />} />
        <Route path={toRelativePath(ROUTES.AI_CANVAS)} element={<AiCanvasPage />} />
        <Route path={toRelativePath(ROUTES.ANOMALIES)} element={<AnomalyReviewPage />} />
        <Route path={toRelativePath(ROUTES.REVIEW_QUEUE)} element={<ReviewQueuePage />} />
        <Route path={toRelativePath(ROUTES.DATA_HEALTH)} element={<DataHealthPage />} />
        <Route path={toRelativePath(ROUTES.GOALS)} element={<GoalsPage />} />
        <Route path={toRelativePath(ROUTES.SUBSCRIPTIONS)} element={<SubscriptionTrackerPage />} />
        <Route path={toRelativePath(ROUTES.BILL_CALENDAR)} element={<BillCalendarPage />} />
        <Route path={toRelativePath(ROUTES.FIRE_CALCULATOR)} element={<FIRECalculatorPage />} />
        <Route path={toRelativePath(ROUTES.MORE)} element={<MorePage />} />
        <Route path={toRelativePath(ROUTES.ADMIN)} element={<AdminPage />} />
        {/* 404 catch-all for unmatched routes */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

// Landing page that shows HomePage
function LandingPage() {
  const isLoading = useAuthStore((state) => state.isLoading)

  if (isLoading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background" aria-label="Authenticating">
        <Spinner />
      </div>
    )
  }

  return <HomePage />
}

/** Extracted style object for the Toaster component (avoids recreating on every render).
 *  Uses CSS tokens so toasts flip with the light/dark theme instead of always
 *  rendering as a dark overlay chip (which was unreadable in light mode). */
const TOASTER_STYLE: React.CSSProperties = {
  background: 'var(--color-popover)',
  border: '1px solid var(--glass-border-strong)',
  color: 'var(--color-foreground)',
  // Sonner's list sets a system font, so name the app's rather than inherit.
  fontFamily: 'var(--font-sans)',
  boxShadow: 'var(--glass-shadow-strong)',
  borderRadius: 'var(--radius-lg)',
  padding: '0.875rem 1.125rem',
}

const TOASTER_OPTIONS = {
  duration: 4000,
  style: TOASTER_STYLE,
} as const

/** Safe-area-aware offsets from index.css, so toasts clear the phone tab bar,
 *  the home indicator and a landscape notch. */
const TOASTER_OFFSET = {
  bottom: 'var(--toast-offset-bottom)',
  left: 'var(--toast-offset-left)',
  right: 'var(--toast-offset-right)',
} as const

function App() {
  const resolvedTheme = useThemeStore((state) => state.resolved)
  const motionMode = useMotionStore((state) => state.mode)

  return (
    <ErrorBoundary>
      <ThemeWatcher />
      <MotionWatcher />
      <MotionConfig
        reducedMotion={motionMode === 'reduced' ? 'always' : 'never'}
        skipAnimations={motionMode === 'reduced'}
      >
      <QueryClientProvider client={queryClient}>
        <AuthInitializer>
          <PreferencesProvider>
            <BrowserRouter basename={import.meta.env.BASE_URL} useTransitions={false}>
              <ChunkErrorBoundary>
              <Suspense fallback={<PageLoader />}>
                <AppRoutes />
              </Suspense>
              </ChunkErrorBoundary>
            </BrowserRouter>
            <Toaster
              position="bottom-right"
              theme={resolvedTheme}
              toastOptions={TOASTER_OPTIONS}
              offset={TOASTER_OFFSET}
              mobileOffset={TOASTER_OFFSET}
            />
          </PreferencesProvider>
        </AuthInitializer>
      </QueryClientProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}

export default App

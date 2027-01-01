import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Upload,
  Settings2,
  BarChart3,
  CircleDollarSign,
  GitCompareArrows,
  CalendarDays,
  Wallet,
  LineChart,
  TrendingUp,
  Target,
  Coins,
  CreditCard,
  Wallet2,
  Goal,
  Flame,
  AlertTriangle,
  ListChecks,
  Globe,
  FileText,
  HeartPulse,
  Landmark,
  Receipt,
  Store,
  Sparkles,
  ShieldCheck,
  LogOut,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { ROUTES } from '@/constants'
import { PageContainer, PageHeader } from '@/components/ui'
import { useIsAdmin } from '@/hooks/api/useAdminStats'
import { useAnomalyCounts, useBudgets } from '@/hooks/api/useAnalyticsV2'
import { useLogout } from '@/hooks/api/useAuth'
import { exitDemoMode } from '@/lib/demo'
import { useDemoStore } from '@/store/demoStore'

interface MoreItem {
  to: string
  label: string
  icon: LucideIcon
  color: string
  /** Shown only to an account the server marks `is_admin`, never in demo mode. */
  adminOnly?: boolean
}

interface MoreSection {
  title: string
  items: MoreItem[]
}

// The phone-only "More" page groups everything that didn't earn a bottom-tab
// slot. Grouping mirrors the desktop sidebar sections so users who already
// have a mental model don't have to relearn it. Colors are finance-semantic
// (income=green, expense=red, investment=blue, savings=purple, etc.) so the
// grid is scannable at a glance.
// Grouping mirrors the desktop sidebar exactly so the mental model is shared
// across viewports: Analytics, Wealth (Net Worth +
// Investments merged), Commitments, Planning, Tax, and a Data section that now
// includes Transactions (was missing on mobile -- desktop/mobile parity fix).
const SECTIONS: readonly MoreSection[] = [
  {
    title: 'Analytics',
    items: [
      { to: ROUTES.SPENDING_ANALYSIS, label: 'Expense', icon: BarChart3, color: 'text-app-red' },
      { to: ROUTES.MERCHANT_INTELLIGENCE, label: 'Merchant Intelligence', icon: Store, color: 'text-app-orange' },
      { to: ROUTES.INCOME_ANALYSIS, label: 'Income', icon: CircleDollarSign, color: 'text-app-green' },
      { to: ROUTES.COMPARISON, label: 'Comparison', icon: GitCompareArrows, color: 'text-app-blue' },
      { to: ROUTES.YEAR_IN_REVIEW, label: 'Year in Review', icon: CalendarDays, color: 'text-app-purple' },
      { to: ROUTES.AI_CANVAS, label: 'AI Canvas', icon: Sparkles, color: 'text-app-purple' },
    ],
  },
  {
    title: 'Wealth',
    items: [
      { to: ROUTES.NET_WORTH, label: 'Net Worth', icon: Wallet, color: 'text-app-indigo' },
      { to: ROUTES.TRENDS_FORECASTS, label: 'Forecasts', icon: LineChart, color: 'text-app-teal' },
      { to: ROUTES.INVESTMENT_ANALYTICS, label: 'Investments', icon: TrendingUp, color: 'text-app-blue' },
      { to: ROUTES.MUTUAL_FUND_PROJECTION, label: 'Projections', icon: Target, color: 'text-app-purple' },
      { to: ROUTES.RETURNS_ANALYSIS, label: 'Returns', icon: Coins, color: 'text-app-yellow' },
    ],
  },
  {
    title: 'Commitments',
    items: [
      { to: ROUTES.SUBSCRIPTIONS, label: 'Recurring', icon: CreditCard, color: 'text-app-teal' },
      { to: ROUTES.BILL_CALENDAR, label: 'Bill Calendar', icon: CalendarDays, color: 'text-app-orange' },
    ],
  },
  {
    title: 'Planning',
    items: [
      { to: ROUTES.BUDGETS, label: 'Budgets', icon: Wallet2, color: 'text-app-green' },
      { to: ROUTES.GOALS, label: 'Goals', icon: Goal, color: 'text-app-purple' },
      { to: ROUTES.FIRE_CALCULATOR, label: 'FIRE', icon: Flame, color: 'text-app-orange' },
      { to: ROUTES.ANOMALIES, label: 'Anomalies', icon: AlertTriangle, color: 'text-app-red' },
      { to: ROUTES.REVIEW_QUEUE, label: 'Review', icon: ListChecks, color: 'text-app-blue' },
      { to: ROUTES.DATA_HEALTH, label: 'Data Health', icon: HeartPulse, color: 'text-app-teal' },
    ],
  },
  {
    title: 'Tax',
    items: [
      { to: ROUTES.TAX_PLANNING, label: 'Income Tax', icon: Landmark, color: 'text-app-indigo' },
      { to: ROUTES.GST_ANALYSIS, label: 'GST', icon: Receipt, color: 'text-app-teal' },
      { to: ROUTES.FOREIGN_ASSETS, label: 'Foreign Assets', icon: Globe, color: 'text-app-blue' },
      { to: ROUTES.AIS_IMPORT, label: 'AIS', icon: FileText, color: 'text-app-purple' },
    ],
  },
  {
    title: 'Data',
    items: [
      { to: ROUTES.TRANSACTIONS, label: 'Transactions', icon: Receipt, color: 'text-app-blue' },
      { to: ROUTES.UPLOAD, label: 'Upload', icon: Upload, color: 'text-app-blue' },
      { to: ROUTES.SETTINGS, label: 'Settings', icon: Settings2, color: 'text-text-secondary' },
      { to: ROUTES.ADMIN, label: 'Admin', icon: ShieldCheck, color: 'text-app-orange', adminOnly: true },
    ],
  },
]

/** Admin-only tiles dropped for everyone else; no section is admin-only, so none goes empty. */
function sectionsFor(isAdmin: boolean): readonly MoreSection[] {
  if (isAdmin) return SECTIONS
  return SECTIONS.map((section) => ({ ...section, items: section.items.filter((item) => !item.adminOnly) }))
}

// The panel sits inside the link because the shared hover lift and border rule
// targets `a:hover .ledger-panel`; hover utilities on the panel itself lose to its
// unlayered border and background.
function MoreTile({ item, badge = 0 }: Readonly<{ item: MoreItem; badge?: number }>) {
  return (
    <Link
      to={item.to}
      className="block rounded-lg max-sm:last:odd:col-span-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
    >
      <div className="ledger-panel relative flex h-full min-h-24 flex-col items-center justify-center gap-2 p-panel transition-colors active:scale-[0.98] md:min-h-16 md:flex-row md:justify-start">
        <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--overlay-3)]">
          <item.icon className={`size-5 ${item.color}`} aria-hidden="true" />
        </div>
        <span className="min-w-0 text-center text-xs leading-tight text-foreground md:text-left">
          {item.label}
        </span>
        {badge > 0 && (
          <>
            <span
              className="absolute right-1.5 top-1.5 h-4 min-w-[16px] rounded-full bg-app-red px-1 text-center text-[10px] font-semibold leading-4 text-destructive-foreground tabular-nums"
              aria-hidden="true"
            >
              {badge > 9 ? '9+' : badge}
            </span>
            <span className="sr-only">{badge} items need attention</span>
          </>
        )}
      </div>
    </Link>
  )
}

export default function MorePage() {
  const logout = useLogout()
  const navigate = useNavigate()
  const isAdmin = useIsAdmin()
  const isDemoMode = useDemoStore((state) => state.isDemoMode)
  const queryClient = useQueryClient()
  // The two counts the More tab badge adds up, shown on the tiles that own them.
  const anomalyCount = useAnomalyCounts({ include_reviewed: false }).data?.count ?? 0
  const { data: budgets = [] } = useBudgets({ active_only: true })
  const badges: Record<string, number> = {
    [ROUTES.ANOMALIES]: anomalyCount,
    [ROUTES.BUDGETS]: budgets.filter((b) => b.usage_pct >= b.alert_threshold).length,
  }

  const handleSignOut = () => {
    if (isDemoMode) {
      exitDemoMode(queryClient, navigate)
      return
    }
    // Block body + `void`: the mutate callback must return void, and navigate
    // is typed `void | Promise<void>` (returns undefined under BrowserRouter).
    // A failed logout still clears client state via useLogout's onSettled,
    // so nothing is silenced here.
    logout.mutate(undefined, { onSuccess: () => { void navigate('/') } })
  }

  return (
    <PageContainer>
      <PageHeader title="More" subtitle="All workspace tools, grouped by workflow" />

      {sectionsFor(isAdmin).map((section, sIdx) => (
        <motion.section
          key={section.title}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: sIdx * 0.03 }}
          className="space-y-3 pt-2"
        >
          <h2 className="text-panel-title text-foreground">
            {section.title}
          </h2>
          <div className="grid grid-cols-2 gap-tile sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {section.items.map((item) => (
              <MoreTile key={item.to} item={item} badge={badges[item.to]} />
            ))}
          </div>
        </motion.section>
      ))}

      {/* The sections carry pt-2 on top of the page gap; this matches it. */}
      <div className="pt-2">
      <button
        type="button"
        onClick={handleSignOut}
        disabled={logout.isPending}
        aria-busy={logout.isPending}
        className="ledger-control flex min-h-11 w-full items-center justify-center gap-2 rounded-full border p-3 text-app-red transition-colors hover:bg-app-red/5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:opacity-50"
      >
        <LogOut className="size-4" aria-hidden="true" />
        <span className="text-sm font-medium">
          {isDemoMode && 'Exit demo'}
          {!isDemoMode && (logout.isPending ? 'Signing out...' : 'Sign out')}
        </span>
      </button>
      </div>
    </PageContainer>
  )
}

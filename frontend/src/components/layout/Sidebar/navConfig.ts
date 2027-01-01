import {
  CalendarClock,
  ChartPie,
  LayoutDashboard,
  Upload,
  Receipt,
  TrendingUp,
  Landmark,
  BarChart3,
  LineChart,
  ArrowRightLeft,
  Wallet,
  CircleDollarSign,
  Coins,
  Target,
  GitCompareArrows,
  CalendarDays,
  Wallet2,
  AlertTriangle,
  Goal,
  CreditCard,
  Settings2,
  Flame,
  FileText,
  Globe,
  ListChecks,
  HeartPulse,
  Store,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { ROUTES } from '@/constants'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  /** Shown only to an account the server marks `is_admin`, never in demo mode. */
  adminOnly?: boolean
}

export interface NavSection {
  title: string
  /** The section's one icon on the desktop rail. */
  icon: LucideIcon
  items: NavItem[]
}

export const dashboardItem: NavItem = {
  path: ROUTES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard,
}

/**
 * Transactions is a first-class destination (it's one of the four mobile tabs),
 * so it sits top-level with Dashboard rather than alone in a
 * single-item "Data" group.
 */
export const transactionsItem: NavItem = {
  path: ROUTES.TRANSACTIONS, label: 'Transactions', icon: Receipt,
}

/**
 * Sections are ordered to follow the natural money decision-flow --
 * "where did it go -> what comes in -> what's left -> grow it -> plan ahead ->
 * what I owe" -- so the sidebar reads like how people think about their money
 * (mental-model fit) rather than by implementation area.
 *
 * IA changes (2026-06-28, from the IA audit):
 *  - Net Worth + Investments merged into one "Wealth" domain section (D).
 *  - The single-item "Transactions" dead-end section folded into a bottom
 *    "Data" section alongside Upload & Sync and Settings (C + elevate Upload, E).
 *  - "Tracking" renamed "Commitments" to signal subscriptions/bills intent.
 */
export const navigationSections: NavSection[] = [
  {
    title: 'Analytics',
    icon: ChartPie,
    items: [
      { path: ROUTES.SPENDING_ANALYSIS, label: 'Expense Analysis', icon: BarChart3 },
      // Sits under Expense Analysis because it answers the next question that
      // page raises: the 12 categories say what kind of spend, this says who
      // was actually paid.
      { path: ROUTES.MERCHANT_INTELLIGENCE, label: 'Merchant Intelligence', icon: Store },
      { path: ROUTES.INCOME_ANALYSIS, label: 'Income Analysis', icon: CircleDollarSign },
      { path: ROUTES.INCOME_EXPENSE_FLOW, label: 'Cash Flow', icon: ArrowRightLeft },
      { path: ROUTES.COMPARISON, label: 'Comparison', icon: GitCompareArrows },
      { path: ROUTES.YEAR_IN_REVIEW, label: 'Year in Review', icon: CalendarDays },
      // Last in Analytics: the open-ended version of the pages above, for any
      // chart they do not already draw.
      { path: ROUTES.AI_CANVAS, label: 'AI Canvas', icon: Sparkles },
    ],
  },
  {
    title: 'Wealth',
    icon: TrendingUp,
    items: [
      { path: ROUTES.NET_WORTH, label: 'Net Worth', icon: Wallet },
      { path: ROUTES.TRENDS_FORECASTS, label: 'Trends & Forecasts', icon: LineChart },
      { path: ROUTES.INVESTMENT_ANALYTICS, label: 'Investment Analytics', icon: TrendingUp },
      { path: ROUTES.MUTUAL_FUND_PROJECTION, label: 'Projections', icon: Target },
      { path: ROUTES.RETURNS_ANALYSIS, label: 'Returns Analysis', icon: Coins },
    ],
  },
  {
    title: 'Commitments',
    icon: CalendarClock,
    items: [
      { path: ROUTES.SUBSCRIPTIONS, label: 'Recurring', icon: CreditCard },
      { path: ROUTES.BILL_CALENDAR, label: 'Bill Calendar', icon: CalendarDays },
    ],
  },
  {
    title: 'Planning',
    icon: Target,
    items: [
      { path: ROUTES.BUDGETS, label: 'Budgets', icon: Wallet2 },
      { path: ROUTES.GOALS, label: 'Financial Goals', icon: Goal },
      { path: ROUTES.FIRE_CALCULATOR, label: 'FIRE Calculator', icon: Flame },
      { path: ROUTES.ANOMALIES, label: 'Anomaly Review', icon: AlertTriangle },
      { path: ROUTES.REVIEW_QUEUE, label: 'Review Queue', icon: ListChecks },
      // Sits beside Anomaly Review because both answer "can I trust what the
      // other pages are showing me" -- one about individual rows, one about
      // whether the ledger is current at all.
      { path: ROUTES.DATA_HEALTH, label: 'Data Health', icon: HeartPulse },
    ],
  },
  {
    title: 'Tax',
    icon: Landmark,
    items: [
      { path: ROUTES.TAX_PLANNING, label: 'Income Tax', icon: Landmark },
      { path: ROUTES.GST_ANALYSIS, label: 'Indirect Tax (GST)', icon: Receipt },
      { path: ROUTES.FOREIGN_ASSETS, label: 'Foreign Assets', icon: Globe },
      { path: ROUTES.AIS_IMPORT, label: 'AIS Import', icon: FileText },
    ],
  },
  {
    // Last, and only for LEDGER_SYNC_ADMIN_EMAILS accounts: app-wide totals.
    title: 'Owner',
    icon: ShieldCheck,
    items: [{ path: ROUTES.ADMIN, label: 'Admin', icon: ShieldCheck, adminOnly: true }],
  },
]

/** The sections this account sees: admin-only items dropped, then any section left empty. */
export function visibleSections(isAdmin: boolean): NavSection[] {
  if (isAdmin) return navigationSections
  return navigationSections
    .map((section) => ({ ...section, items: section.items.filter((item) => !item.adminOnly) }))
    .filter((section) => section.items.length > 0)
}

/**
 * Bottom utility bar is the single home for Upload & Sync and Settings --
 * always visible above the profile, no scrolling through the nav groups.
 * They were previously duplicated in the Data section; the duplication read
 * as two different destinations, so the list entries were dropped.
 */
export const utilityItems: NavItem[] = [
  { path: ROUTES.UPLOAD, label: 'Upload & Sync', icon: Upload },
  { path: ROUTES.SETTINGS, label: 'Settings', icon: Settings2 },
]

// Alert-level badge routes (shown with red variant)
export const ALERT_BADGE_ROUTES: Set<string> = new Set([ROUTES.ANOMALIES, ROUTES.BUDGETS])

/** Alerts waiting on the pages of a group. */
export const alertCount = (items: readonly NavItem[], counts: Record<string, number>): number =>
  items.reduce((sum, { path }) => sum + (ALERT_BADGE_ROUTES.has(path) ? counts[path] ?? 0 : 0), 0)

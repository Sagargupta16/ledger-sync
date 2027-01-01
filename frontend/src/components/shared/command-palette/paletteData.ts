import {
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  CalendarDays,
  CircleDollarSign,
  Coins,
  CreditCard,
  FileText,
  Flame,
  GitCompareArrows,
  Globe,
  Goal,
  HeartPulse,
  Landmark,
  LayoutDashboard,
  LineChart,
  ListChecks,
  Receipt,
  SlidersHorizontal,
  Sparkles,
  Store,
  Target,
  TrendingUp,
  Upload,
  Wallet,
  Wallet2,
  type LucideIcon,
} from 'lucide-react'

import { ROUTES } from '@/constants'
import type { Transaction } from '@/types'

export interface PageEntry {
  path: string
  label: string
  icon: LucideIcon
  keywords: string[]
}

export const PAGE_ENTRIES: PageEntry[] = [
  { path: ROUTES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard, keywords: ['home', 'summary', 'overview', 'whole picture', 'complete picture'] },
  { path: ROUTES.UPLOAD, label: 'Upload & Sync', icon: Upload, keywords: ['import', 'csv', 'file', 'data'] },
  { path: ROUTES.TRANSACTIONS, label: 'All Transactions', icon: Receipt, keywords: ['payments', 'history', 'list'] },
  { path: ROUTES.SPENDING_ANALYSIS, label: 'Expense Analysis', icon: BarChart3, keywords: ['spending', 'categories', 'breakdown'] },
  { path: ROUTES.MERCHANT_INTELLIGENCE, label: 'Merchant Intelligence', icon: Store, keywords: ['merchants', 'payees', 'shops', 'vendors'] },
  { path: ROUTES.INCOME_ANALYSIS, label: 'Income Analysis', icon: CircleDollarSign, keywords: ['earnings', 'revenue', 'salary'] },
  { path: ROUTES.INCOME_EXPENSE_FLOW, label: 'Cash Flow', icon: ArrowRightLeft, keywords: ['money', 'flow', 'income expense'] },
  { path: ROUTES.COMPARISON, label: 'Comparison', icon: GitCompareArrows, keywords: ['compare', 'vs', 'difference', 'period'] },
  { path: ROUTES.TRENDS_FORECASTS, label: 'Trends & Forecasts', icon: LineChart, keywords: ['prediction', 'future', 'projection'] },
  { path: ROUTES.NET_WORTH, label: 'Net Worth Tracker', icon: Wallet, keywords: ['assets', 'liabilities', 'balance', 'wealth'] },
  { path: ROUTES.INVESTMENT_ANALYTICS, label: 'Investment Analytics', icon: TrendingUp, keywords: ['portfolio', 'stocks', 'returns'] },
  { path: ROUTES.MUTUAL_FUND_PROJECTION, label: 'SIP Projections', icon: Target, keywords: ['mutual fund', 'sip', 'forecast'] },
  { path: ROUTES.RETURNS_ANALYSIS, label: 'Returns Analysis', icon: Coins, keywords: ['roi', 'gains', 'performance'] },
  { path: ROUTES.TAX_PLANNING, label: 'Income Tax', icon: Landmark, keywords: ['tax', 'deductions', '80c', 'planning', 'income tax'] },
  { path: ROUTES.GST_ANALYSIS, label: 'Indirect Tax (GST)', icon: Receipt, keywords: ['gst', 'indirect tax', 'vat', 'goods services'] },
  { path: ROUTES.FOREIGN_ASSETS, label: 'Foreign Assets', icon: Globe, keywords: ['schedule fa', 'rsu', 'foreign', 'shares', 'dividend'] },
  { path: ROUTES.AIS_IMPORT, label: 'AIS Import', icon: FileText, keywords: ['ais', 'annual information statement', 'tis', 'tds'] },
  { path: ROUTES.BUDGETS, label: 'Budget Manager', icon: Wallet2, keywords: ['budget', 'plan', 'limit', 'allocation'] },
  { path: ROUTES.SUBSCRIPTIONS, label: 'Recurring', icon: CreditCard, keywords: ['subscriptions', 'recurring', 'repeating'] },
  { path: ROUTES.BILL_CALENDAR, label: 'Bill Calendar', icon: CalendarDays, keywords: ['bills', 'due dates', 'calendar', 'upcoming'] },
  { path: ROUTES.GOALS, label: 'Financial Goals', icon: Goal, keywords: ['savings goal', 'target', 'milestone'] },
  { path: ROUTES.FIRE_CALCULATOR, label: 'FIRE Calculator', icon: Flame, keywords: ['fire', 'retirement', 'financial independence', 'corpus'] },
  { path: ROUTES.ANOMALIES, label: 'Anomaly Review', icon: AlertTriangle, keywords: ['unusual', 'suspicious', 'outlier'] },
  { path: ROUTES.REVIEW_QUEUE, label: 'Review Queue', icon: ListChecks, keywords: ['review', 'categorize', 'confirm', 'newest transactions'] },
  { path: ROUTES.DATA_HEALTH, label: 'Data Health', icon: HeartPulse, keywords: ['health', 'importer', 'stale', 'ledger current'] },
  { path: ROUTES.YEAR_IN_REVIEW, label: 'Year in Review', icon: CalendarDays, keywords: ['annual', 'yearly', 'recap'] },
  { path: ROUTES.AI_CANVAS, label: 'AI Canvas', icon: Sparkles, keywords: ['ai', 'assistant', 'chart'] },
  { path: ROUTES.SETTINGS, label: 'Settings', icon: SlidersHorizontal, keywords: ['preferences', 'config', 'accounts', 'account classification'] },
]

export interface PageResult {
  kind: 'page'
  entry: PageEntry
}

export interface TransactionResult {
  kind: 'transaction'
  transaction: Transaction
}

export type PaletteResult = PageResult | TransactionResult

/** 0 = the query starts a word, 1 = it sits inside one, 2 = no match. */
function matchRank(text: string, query: string): number {
  const haystack = text.toLowerCase()
  const needle = query.toLowerCase()
  if (!haystack.includes(needle)) return 2
  return haystack.split(/[^a-z0-9]+/).some((_, i, words) => words.slice(i).join(' ').startsWith(needle)) ? 0 : 1
}

/** A label matches anywhere, a keyword only from a word start: "rent" is not "ledger current". */
function pageRank({ label, keywords }: PageEntry, query: string): number {
  if (keywords.some((keyword) => matchRank(keyword, query) === 0)) return 0
  return matchRank(label, query)
}

/** Matching pages, word-start matches first; the list order holds within a rank. */
export function searchPages(query: string): PageEntry[] {
  return PAGE_ENTRIES
    .map((entry) => ({ entry, rank: pageRank(entry, query) }))
    .filter(({ rank }) => rank < 2)
    .sort((a, b) => a.rank - b.rank)
    .map(({ entry }) => entry)
}

export const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
}

export const panelVariants = {
  hidden: { opacity: 0, scale: 0.96, y: -10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring' as const, damping: 30, stiffness: 400 },
  },
  exit: { opacity: 0, scale: 0.96, y: -10, transition: { duration: 0.15 } },
}

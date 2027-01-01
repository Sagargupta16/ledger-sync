import type {
  AccountBalances,
  CategoryBreakdown,
  MasterCategories,
  MonthlyAggregation,
  TotalsData,
} from '@/services/api/calculations'
import type { TrendsData } from '@/services/api/analytics'
import type { Transaction } from '@/types'

import { capitalLossConfig, isCapitalLoss, type ExpenseClassificationConfig } from '@/lib/expenseClassification'
import { savingsRatePercentFromNet } from '@/lib/savingsRate'

import { filterByDateRange, isExpense, isIncome, isTransfer, monthKey, sum } from './demoHelpers'
import { DEMO_CAPITAL_LOSS_CATEGORIES } from './demoPreferences'

/** The demo user's classified loss keys -- the set the real endpoints would read. */
const DEMO_LOSS_CONFIG = capitalLossConfig(DEMO_CAPITAL_LOSS_CATEGORIES)

/**
 * True for a demo Expense row classified as a realised loss. `lossConfig`
 * defaults to the demo user's own keys; tests pass another set to exercise the
 * classified path the demo ledger itself never reaches.
 */
export function isDemoCapitalLoss(
  tx: Transaction,
  lossConfig: ExpenseClassificationConfig = DEMO_LOSS_CONFIG,
): boolean {
  return isExpense(tx) && isCapitalLoss(tx, lossConfig)
}

/**
 * Split demo expense rows into consumption and realised capital loss.
 *
 * A realised capital loss is booked as an Expense row so the cash column
 * balances, but it is a negative investment return, not consumption, so it stays
 * out of `total_expenses` -- the same split as `expense_sum_col(...,
 * loss_keys=...)` on the backend, over the same classified keys.
 */
function splitDemoExpenses(
  txs: Transaction[],
  lossConfig: ExpenseClassificationConfig,
): { spending: number; capitalLoss: number } {
  let spending = 0
  let capitalLoss = 0
  for (const tx of txs) {
    if (!isExpense(tx)) continue
    if (isDemoCapitalLoss(tx, lossConfig)) capitalLoss += tx.amount
    else spending += tx.amount
  }
  return { spending, capitalLoss }
}

export function generateDemoTotals(
  txs: Transaction[],
  params?: { start_date?: string; end_date?: string },
  lossConfig: ExpenseClassificationConfig = DEMO_LOSS_CONFIG,
): TotalsData {
  const filtered = filterByDateRange(txs, params?.start_date, params?.end_date)
  const income = sum(filtered.filter(isIncome).map((t) => t.amount))
  const { spending, capitalLoss } = splitDemoExpenses(filtered, lossConfig)
  // The cash really left, so net savings must reconcile against balances --
  // hence the loss is subtracted here, matching the endpoint.
  const netSavings = income - spending - capitalLoss
  return {
    total_income: income,
    total_expenses: spending,
    capital_losses: capitalLoss,
    net_savings: netSavings,
    // The `savings_rate` FIELD on this payload is the endpoint's field, and
    // `_totals_payload` publishes `net_savings / total_income` -- so the loss IS
    // carried by the rate. Deriving it from `netSavings` (rather than from
    // `{income, spending}`, which would answer the CONSUMPTION question and read
    // 60 where the endpoint reads 40) keeps demo mode a faithful mock and keeps
    // the rate arithmetically consistent with the `net_savings` beside it. See
    // the "TWO RATES, TWO QUESTIONS" section in lib/savingsRate.ts.
    //
    // The API field is a plain number, so the no-income case takes the explicit
    // 0 fallback rather than a hand-rolled `: 0` branch.
    savings_rate: savingsRatePercentFromNet(netSavings, income) ?? 0,
    transaction_count: filtered.length,
  }
}

export function generateDemoMonthlyAggregation(
  txs: Transaction[],
  params?: { start_date?: string; end_date?: string },
  lossConfig: ExpenseClassificationConfig = DEMO_LOSS_CONFIG,
): MonthlyAggregation {
  const filtered = filterByDateRange(txs, params?.start_date, params?.end_date)
  const result: MonthlyAggregation = {}
  // Losses are held apart from `expense` per month, exactly as the backend's
  // `/monthly-aggregation` does (expense excludes them, the row COUNT still
  // includes them, net_savings subtracts them). The dashboard derives its
  // month-over-month savings rate from these buckets, so a loss left in
  // `expense` here would contradict the totals KPI beside it.
  const lossesByMonth: Record<string, number> = {}
  for (const tx of filtered) {
    const mk = monthKey(tx.date)
    if (!result[mk])
      result[mk] = {
        income: 0,
        expense: 0,
        net_savings: 0,
        transactions: 0,
        income_count: 0,
        expense_count: 0,
      }
    const entry = result[mk]
    if (isIncome(tx)) {
      entry.income += tx.amount
      entry.income_count++
    } else if (isExpense(tx)) {
      if (isDemoCapitalLoss(tx, lossConfig)) lossesByMonth[mk] = (lossesByMonth[mk] ?? 0) + tx.amount
      else entry.expense += tx.amount
      entry.expense_count++
    }
    entry.transactions++
  }
  for (const [mk, entry] of Object.entries(result)) {
    entry.net_savings = entry.income - entry.expense - (lossesByMonth[mk] ?? 0)
  }
  return result
}

const OPENING_BALANCES: Record<string, number> = {
  'SBI Savings': 280000,
  'HDFC Salary': 95000,
  'Axis Bank': 45000,
  Cash: 8000,
  'EPF Account': 180000,
  'PPF Account': 120000,
  'Groww Stocks': 150000,
  'Groww Mutual Funds': 200000,
  'SBI FD': 100000,
  'GPay UPI': 2000,
  'Pluxee Wallet': 1500,
  'Amazon Wallet': 500,
}

const NON_NEGATIVE_ACCOUNTS = new Set([
  'SBI Savings',
  'HDFC Salary',
  'Axis Bank',
  'Cash',
  'GPay UPI',
  'Pluxee Wallet',
  'Amazon Wallet',
  'EPF Account',
  'PPF Account',
  'Groww Stocks',
  'Groww Mutual Funds',
  'SBI FD',
])

type AccountEntry = { balance: number; transactions: number; last_transaction: string | null }

function ensureAccount(accounts: Record<string, AccountEntry>, name: string): AccountEntry {
  if (!accounts[name]) accounts[name] = { balance: 0, transactions: 0, last_transaction: null }
  return accounts[name]
}

function applyBalanceDelta(entry: AccountEntry, tx: Transaction): void {
  if (isIncome(tx)) entry.balance += tx.amount
  else if (isExpense(tx)) entry.balance -= tx.amount
  else if (isTransfer(tx)) entry.balance -= tx.amount
}

function recordTransaction(entry: AccountEntry, date: string): void {
  entry.transactions++
  if (!entry.last_transaction || date > entry.last_transaction) {
    entry.last_transaction = date
  }
}

function creditTransferDestination(
  accounts: Record<string, AccountEntry>,
  tx: Transaction,
): void {
  if (!isTransfer(tx) || !tx.to_account) return
  const dest = ensureAccount(accounts, tx.to_account)
  dest.balance += tx.amount
  recordTransaction(dest, tx.date)
}

function clampNonNegativeBalances(accounts: Record<string, AccountEntry>): void {
  for (const [name, data] of Object.entries(accounts)) {
    if (NON_NEGATIVE_ACCOUNTS.has(name) && data.balance < 0) {
      data.balance = 0
    }
  }
}

/**
 * Mirrors `account_balances(db, user, start_date, end_date)`: the flows of the
 * rows inside the window. An as-of read (no `start_date`, optional `end_date`)
 * is the demo's synthetic opening position plus every flow through `end_date`;
 * a windowed read is the window's flows alone, as on the real endpoint, so the
 * opening balances and the non-negative clamp apply only to the as-of read.
 * `end_date` used to be ignored, so a returns window ending last year answered
 * with today's balances.
 */
export function generateDemoAccountBalances(
  txs: Transaction[],
  params: { start_date?: string; end_date?: string } = {},
): AccountBalances {
  const accounts: Record<string, AccountEntry> = {}
  const asOf = !params.start_date

  if (asOf) {
    for (const [name, balance] of Object.entries(OPENING_BALANCES)) {
      accounts[name] = { balance, transactions: 0, last_transaction: null }
    }
  }

  for (const tx of filterByDateRange(txs, params.start_date, params.end_date)) {
    const entry = ensureAccount(accounts, tx.account)
    applyBalanceDelta(entry, tx)
    recordTransaction(entry, tx.date)
    creditTransferDestination(accounts, tx)
  }

  if (asOf) clampNonNegativeBalances(accounts)

  const balances = Object.values(accounts).map((a) => a.balance)
  // Mirrors `_compute_account_statistics` exactly: the five summary numbers are
  // NESTED under `statistics`, and a zero balance is counted as NEITHER positive
  // nor negative (backend uses `> 0` / `< 0`, so the two counts need not sum to
  // `total_accounts`). The old flat literal plus `>= 0` / `length - positive`
  // made demo mode answer a shape and a count the real endpoint never serves.
  return {
    accounts,
    statistics: {
      total_accounts: balances.length,
      total_balance: sum(balances),
      average_balance: balances.length > 0 ? sum(balances) / balances.length : 0,
      positive_accounts: balances.filter((b) => b > 0).length,
      negative_accounts: balances.filter((b) => b < 0).length,
    },
  }
}

/**
 * The demo's net worth before its first transaction: the all-time balance
 * total minus the ledger's net cash flow (income less expense; transfers move
 * money between the user's own accounts).
 *
 * The balance hero (`/account-balances`) starts from `OPENING_BALANCES` and
 * clamps the cash accounts the synthetic ledger overdraws, while the trend
 * (`/daily-net-worth`) summed flows from zero, so the demo Net Worth page ended
 * its trend 1,927,510 below its own hero (5,885,190 vs 3,957,680, measured
 * 2026-09-30). The real endpoints share one basis -- balances ARE the summed
 * flows -- so the trend is seeded with this difference and ends exactly on the
 * hero.
 */
export function demoOpeningNetWorth(txs: Transaction[]): number {
  const netFlow = sum(txs.filter(isIncome).map((t) => t.amount)) - sum(txs.filter(isExpense).map((t) => t.amount))
  return generateDemoAccountBalances(txs).statistics.total_balance - netFlow
}

export function generateDemoMasterCategories(txs: Transaction[]): MasterCategories {
  const income: Record<string, string[]> = {}
  const expense: Record<string, string[]> = {}

  for (const tx of txs) {
    if (isTransfer(tx)) continue
    let map: Record<string, string[]> | null = null
    if (isIncome(tx)) map = income
    else if (isExpense(tx)) map = expense
    if (!map) continue
    const cat = tx.category
    const sub = tx.subcategory || 'Other'
    if (!map[cat]) map[cat] = []
    if (!map[cat].includes(sub)) map[cat].push(sub)
  }

  return { income, expense }
}

export function generateDemoCategoryBreakdown(
  txs: Transaction[],
  params?: { start_date?: string; end_date?: string; transaction_type?: 'income' | 'expense' },
): CategoryBreakdown {
  const filtered = filterByDateRange(txs, params?.start_date, params?.end_date)
  const typeFn = params?.transaction_type === 'income' ? isIncome : isExpense
  // `without_capital_losses` on the endpoint: classified losses are not a
  // spending category.
  const relevant = filtered.filter((t) => typeFn(t) && !isDemoCapitalLoss(t))
  const total = sum(relevant.map((t) => t.amount))

  const categories: CategoryBreakdown['categories'] = {}
  for (const tx of relevant) {
    const cat = tx.category
    if (!categories[cat]) categories[cat] = { total: 0, count: 0, percentage: 0, subcategories: {} }
    categories[cat].total += tx.amount
    categories[cat].count++
    const sub = tx.subcategory || 'Other'
    categories[cat].subcategories[sub] = (categories[cat].subcategories[sub] || 0) + tx.amount
  }

  for (const entry of Object.values(categories)) {
    entry.percentage = total > 0 ? (entry.total / total) * 100 : 0
  }

  return { categories, total }
}

export function generateDemoTrends(txs: Transaction[]): TrendsData {
  const monthly = generateDemoMonthlyAggregation(txs)
  const sortedMonths = Object.keys(monthly).sort((a, b) => a.localeCompare(b))

  const monthlyTrends = sortedMonths.map((mk) => ({
    month: mk,
    income: monthly[mk].income,
    expenses: monthly[mk].expense,
    surplus: monthly[mk].income - monthly[mk].expense,
  }))

  const surplusTrend = monthlyTrends.map((m) => ({ month: m.month, surplus: m.surplus }))

  const positiveMonths = monthlyTrends.filter((m) => m.surplus > 0).length
  const consistency = monthlyTrends.length > 0 ? (positiveMonths / monthlyTrends.length) * 100 : 0

  return {
    monthly_trends: monthlyTrends,
    surplus_trend: surplusTrend,
    consistency_score: consistency,
    consistency_measurable: monthlyTrends.length > 1,
  }
}

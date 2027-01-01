/**
 * FIRE (Financial Independence, Retire Early) & Retirement Calculator
 *
 * References:
 * - FIRE movement: Mr. Money Mustache, JL Collins
 * - SWR: Trinity Study (4% rule, adjusted to 3% for India due to higher inflation)
 * - Indian context: 6-7% inflation, 10-12% equity returns, 7-8% debt returns
 */

import { MONTHS_PER_YEAR } from '@/lib/dateUtils'
import { completeMonthSpine } from '@/lib/finance/monthlyAverage'
import { savingsRatePercentFromNet } from '@/lib/savingsRate'

export interface FIREInputDefaults {
  annualIncome: number
  annualExpenses: number
  annualSavings: number
  monthlyExpenses: number
  essentialAnnualExpenses: number
}

/**
 * Annualize over observed monthly rollup keys, retaining the one-month empty
 * fallback and the existing 60% essential-expense planning assumption.
 */
export function deriveFIREInputs(
  totalIncome: number,
  totalExpenses: number,
  observedMonths = 1,
): FIREInputDefaults {
  const months = observedMonths === 0 || Number.isNaN(observedMonths) ? 1 : observedMonths
  const annualIncome = (totalIncome / months) * MONTHS_PER_YEAR
  const annualExpenses = (Math.abs(totalExpenses) / months) * MONTHS_PER_YEAR
  return {
    annualIncome,
    annualExpenses,
    annualSavings: annualIncome - annualExpenses,
    monthlyExpenses: annualExpenses / MONTHS_PER_YEAR,
    essentialAnnualExpenses: annualExpenses * 0.6,
  }
}

export interface MeasuredFIREInputs extends FIREInputDefaults {
  /** Complete months averaged, oldest first; empty when only the month in progress exists. */
  months: readonly string[]
}

/**
 * Yearly income and spending from the average complete month since earning
 * began, so student years do not pull a working life's target down. Income and
 * spending share the same months. With no complete month since the start, every
 * complete month counts; with none at all, the month in progress stands in.
 */
export function measureFIREInputs(
  monthly: Readonly<Record<string, { income: number; expense: number }>>,
  earningStart: string | null,
  now: Date = new Date(),
): MeasuredFIREInputs {
  const observed = Object.keys(monthly).sort((a, b) => a.localeCompare(b))
  // A start saved from before the first import must not add months with no ledger.
  const start = earningStart && earningStart > observed[0] ? earningStart : observed[0]
  const sinceStart = completeMonthSpine(observed, { start }, now)
  const months = sinceStart.length > 0 ? sinceStart : completeMonthSpine(observed, {}, now)
  const counted = months.length > 0 ? months : observed
  const sum = (field: 'income' | 'expense') =>
    counted.reduce((total, month) => total + (monthly[month]?.[field] ?? 0), 0)
  return { ...deriveFIREInputs(sum('income'), sum('expense'), counted.length), months }
}

export interface FIREResult {
  fireNumber: number
  coastFIRE: number
  leanFIRE: number
  fatFIRE: number
  /**
   * Barista FIRE: the corpus needed when you plan to cover part of your
   * expenses with ongoing part-time / passion-work income in retirement.
   * Portfolio only needs to fund (annual expenses - part-time income) / SWR,
   * which is materially smaller than full FIRE for anyone planning a soft
   * landing rather than a cold stop.
   */
  baristaFIRE: number
  yearsToFIRE: number
  currentSavingsRate: number
}

export interface RetirementResult {
  requiredCorpus: number
  monthlyExpenseAtRetirement: number
  monthlySIP: number
  lumpSumToday: number
  projectionData: Array<{ year: number; corpus: number; contributed: number }>
}

/**
 * Compute FIRE Number = Annual Expenses / SWR
 */
export function computeFIRENumber(annualExpenses: number, swr = 0.03): number {
  if (swr <= 0) return 0
  return Math.round(annualExpenses / swr)
}

/**
 * Coast FIRE = FIRE Number / (1 + realReturn)^yearsToRetire
 * The amount you need TODAY so it grows to your FIRE Number by retirement.
 */
export function computeCoastFIRE(
  fireNumber: number,
  realReturn: number,
  yearsToRetire: number,
): number {
  if (yearsToRetire <= 0 || realReturn <= -1) return fireNumber
  return Math.round(fireNumber / Math.pow(1 + realReturn, yearsToRetire))
}

/**
 * Lean FIRE = Essential Expenses Only / SWR
 */
export function computeLeanFIRE(essentialAnnualExpenses: number, swr = 0.03): number {
  if (swr <= 0) return 0
  return Math.round(essentialAnnualExpenses / swr)
}

/**
 * Fat FIRE = 2x FIRE Number (comfortable lifestyle with buffer)
 */
export function computeFatFIRE(fireNumber: number): number {
  return Math.round(fireNumber * 2)
}

/**
 * Barista FIRE = (annual expenses - expected part-time annual income) / SWR
 *
 * The assumption: post-FIRE you work a low-stress part-time gig that
 * covers some of your expenses. Your portfolio only has to fund the gap.
 * Clamps at zero when part-time income fully covers expenses (portfolio not
 * required -- you're just working forever, which is fine if it's by choice).
 */
export function computeBaristaFIRE(
  annualExpenses: number,
  partTimeAnnualIncome: number,
  swr = 0.03,
): number {
  if (swr <= 0) return 0
  const gap = Math.max(0, annualExpenses - partTimeAnnualIncome)
  return Math.round(gap / swr)
}

/**
 * Years to FIRE, solving for n in the future-value equation:
 *   P(1+r)^n + S * [((1+r)^n - 1) / r] = F
 * where P = current portfolio, S = annual savings, r = real return, F = FIRE number.
 *
 * Rearranged:
 *   (1+r)^n = (F + S/r) / (P + S/r)
 *   n = ln((F + S/r) / (P + S/r)) / ln(1 + r)
 *
 * Handles edge cases: already at FIRE, zero savings, zero return, zero portfolio.
 */
export function computeYearsToFIRE(
  fireNumber: number,
  annualSavings: number,
  realReturn: number,
  currentPortfolio = 0,
): number {
  // Already there
  if (currentPortfolio >= fireNumber) return 0

  // Zero-growth case: portfolio never grows, must reach via savings alone
  if (realReturn <= 0) {
    if (annualSavings <= 0) return Infinity
    return Math.max(0, (fireNumber - currentPortfolio) / annualSavings)
  }

  // Zero-savings case: pure compounding of existing portfolio
  if (annualSavings <= 0) {
    if (currentPortfolio <= 0) return Infinity
    return Math.max(0, Math.log(fireNumber / currentPortfolio) / Math.log(1 + realReturn))
  }

  // General case: both portfolio growth and ongoing savings
  const savingsPerpetuity = annualSavings / realReturn
  const ratio = (fireNumber + savingsPerpetuity) / (currentPortfolio + savingsPerpetuity)
  if (ratio <= 0) return Infinity
  return Math.max(0, Math.log(ratio) / Math.log(1 + realReturn))
}

/**
 * Compute all FIRE variants.
 */
export function computeFIRE(params: {
  annualExpenses: number
  essentialAnnualExpenses: number
  annualSavings: number
  annualIncome: number
  currentPortfolio?: number
  swr?: number
  realReturn?: number
  yearsToRetire?: number
  /** Expected part-time / passion-work annual income in retirement. Default 0. */
  baristaAnnualIncome?: number
}): FIREResult {
  const {
    annualExpenses,
    essentialAnnualExpenses,
    annualSavings,
    annualIncome,
    currentPortfolio = 0,
    swr = 0.03,
    realReturn = 0.06,
    yearsToRetire = 25,
    baristaAnnualIncome = 0,
  } = params

  const fireNumber = computeFIRENumber(annualExpenses, swr)
  const coastFIRE = computeCoastFIRE(fireNumber, realReturn, yearsToRetire)
  const leanFIRE = computeLeanFIRE(essentialAnnualExpenses, swr)
  const fatFIRE = computeFatFIRE(fireNumber)
  const baristaFIRE = computeBaristaFIRE(annualExpenses, baristaAnnualIncome, swr)
  const yearsToFIRE = computeYearsToFIRE(fireNumber, annualSavings, realReturn, currentPortfolio)
  // Same definition the rest of the app reports, so the FIRE page cannot quote a
  // savings rate that disagrees with the dashboard for the same window.
  const currentSavingsRate = savingsRatePercentFromNet(annualSavings, annualIncome) ?? 0

  return { fireNumber, coastFIRE, leanFIRE, fatFIRE, baristaFIRE, yearsToFIRE, currentSavingsRate }
}

/**
 * Compute retirement corpus required and monthly SIP needed.
 *
 * @param monthlyExpenses - Current monthly expenses
 * @param inflationRate - Annual inflation (default 6.5% for India)
 * @param expectedReturn - Annual return on investments (default 12%)
 * @param yearsToRetirement - Years until retirement
 * @param swr - Safe withdrawal rate (default 3%)
 */
export function computeRetirementCorpus(params: {
  monthlyExpenses: number
  inflationRate?: number
  expectedReturn?: number
  yearsToRetirement: number
  swr?: number
}): RetirementResult {
  const {
    monthlyExpenses,
    inflationRate = 0.065,
    expectedReturn = 0.12,
    yearsToRetirement,
    swr = 0.03,
  } = params

  if (yearsToRetirement <= 0 || monthlyExpenses <= 0) {
    return { requiredCorpus: 0, monthlyExpenseAtRetirement: 0, monthlySIP: 0, lumpSumToday: 0, projectionData: [] }
  }

  // Monthly expenses at retirement (adjusted for inflation)
  const monthlyExpenseAtRetirement = monthlyExpenses * Math.pow(1 + inflationRate, yearsToRetirement)
  const annualExpenseAtRetirement = monthlyExpenseAtRetirement * MONTHS_PER_YEAR

  // Corpus needed = annual expense at retirement / SWR
  const requiredCorpus = Math.round(annualExpenseAtRetirement / swr)

  // Monthly SIP needed -- future-value annuity-due at the effective monthly rate.
  //
  // ``expectedReturn`` is treated as an EFFECTIVE annual return, so the
  // matching monthly rate is (1+r)^(1/12) - 1. Using the naive ``r/12`` here
  // would compound to ~12.68% instead of 12% and understate the required SIP.
  //
  //   Corpus = SIP * [((1+rMonthly)^n - 1) / rMonthly] * (1 + rMonthly)
  //
  // with n = total months, annuity-due (beginning-of-month contributions).
  const monthlyReturn = Math.pow(1 + expectedReturn, 1 / 12) - 1
  const totalMonths = yearsToRetirement * MONTHS_PER_YEAR
  const fvFactor = monthlyReturn > 0
    ? ((Math.pow(1 + monthlyReturn, totalMonths) - 1) / monthlyReturn) * (1 + monthlyReturn)
    : totalMonths
  const monthlySIP = fvFactor > 0 ? Math.round(requiredCorpus / fvFactor) : 0

  // Lump sum today that would grow to the corpus
  const lumpSumToday = Math.round(requiredCorpus / Math.pow(1 + expectedReturn, yearsToRetirement))

  // Year-by-year projection -- model the SAME monthly-contribution annuity-due
  // (rather than one lump annual contribution) so it matches the SIP above.
  const projectionData: RetirementResult['projectionData'] = []
  let accumulated = 0
  let totalContributed = 0
  for (let year = 1; year <= yearsToRetirement; year++) {
    for (let m = 0; m < MONTHS_PER_YEAR; m++) {
      accumulated = (accumulated + monthlySIP) * (1 + monthlyReturn)
      totalContributed += monthlySIP
    }
    projectionData.push({
      year,
      corpus: Math.round(accumulated),
      contributed: Math.round(totalContributed),
    })
  }

  return { requiredCorpus, monthlyExpenseAtRetirement: Math.round(monthlyExpenseAtRetirement), monthlySIP, lumpSumToday, projectionData }
}

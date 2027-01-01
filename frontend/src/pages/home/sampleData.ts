/**
 * Illustrative figures for the anonymous landing page. Nothing here is read
 * from an account, and every visual that renders it carries a "Sample data"
 * label. The figures are internally consistent: the money-flow month is the
 * last chart month, and every KPI is derived from the same numbers.
 */
import { colors } from '@/constants/colors'

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export const formatInr = (value: number): string => inr.format(Math.round(value))
export const formatPercent = (value: number): string => `${value.toFixed(1)}%`

export interface FlowBranch {
  key: string
  label: string
  value: number
  /** CSS custom property reference, safe for SVG fill/stroke. */
  color: string
}

interface SampleMonth {
  month: string
  income: number
  spending: number
}

/** April to September of the sample fiscal year (the Indian FY starts in April). */
export const SAMPLE_FY = 'FY 2026-27'
export const SAMPLE_MONTHS: readonly SampleMonth[] = [
  { month: 'Apr', income: 200_000, spending: 82_000 },
  { month: 'May', income: 200_000, spending: 74_500 },
  { month: 'Jun', income: 200_000, spending: 91_200 },
  { month: 'Jul', income: 235_000, spending: 69_800 },
  { month: 'Aug', income: 200_000, spending: 72_500 },
  { month: 'Sep', income: 200_000, spending: 78_000 },
]

const LATEST = SAMPLE_MONTHS.at(-1) ?? SAMPLE_MONTHS[0]
const MONTHLY_INVESTMENT = 60_000
const MONTHLY_TAX = 24_375

export const SAMPLE_MONTH_LABEL = 'September'
export const SAMPLE_INCOME = LATEST.income

/** The latest sample month's income, split by where it went. */
export const SAMPLE_FLOW: readonly FlowBranch[] = [
  { key: 'spending', label: 'Spending', value: LATEST.spending, color: colors.financial.expense },
  {
    key: 'investments',
    label: 'Investments',
    value: MONTHLY_INVESTMENT,
    color: colors.financial.investment,
  },
  {
    key: 'savings',
    label: 'Savings',
    value: LATEST.income - LATEST.spending - MONTHLY_INVESTMENT - MONTHLY_TAX,
    color: colors.financial.savings,
  },
  { key: 'tax', label: 'Tax', value: MONTHLY_TAX, color: colors.app.orange },
]

/** What a sample month leaves after spending and tax: investments plus savings. */
export const sampleKept = (month: SampleMonth): number => month.income - month.spending - MONTHLY_TAX

/** Share of the latest month's income kept as investments plus savings. */
export const SAMPLE_SAVINGS_RATE =
  (sampleKept(LATEST) / LATEST.income) * 100

/** Net worth at the start of April, then at each month's end: what was kept is added. */
const NET_WORTH_NOW = 2_485_000
const keptByMonth = SAMPLE_MONTHS.map(sampleKept)
export const SAMPLE_NET_WORTH: readonly number[] = keptByMonth.reduceRight<number[]>(
  (series, kept) => [series[0] - kept, ...series],
  [NET_WORTH_NOW],
)
export const SAMPLE_NET_WORTH_GROWTH = (NET_WORTH_NOW / SAMPLE_NET_WORTH[0] - 1) * 100

const totalSpending = SAMPLE_MONTHS.reduce((sum, month) => sum + month.spending, 0)
export const SAMPLE_AVG_SPENDING = totalSpending / SAMPLE_MONTHS.length

/**
 * Tax for FY 2026-27 on a 24 lakh salary, from the app's own calculator: the new
 * regime with its 75,000 standard deduction, the old one with 50,000 and the full
 * 1.5 lakh of section 80C. Cess included, professional tax left out.
 */
export const SAMPLE_TAX = { salary: 2_400_000, newRegime: 292_500, oldRegime: 491_400 } as const

const SIP_MONTHLY = 10_000
const SIP_YEARS = 15
const SIP_MONTHLY_RATE = 0.12 / 12

/** A monthly SIP at an assumed 12% a year: what went in and what it is worth, by year. */
export const SAMPLE_SIP = Array.from({ length: SIP_YEARS + 1 }, (_, year) => {
  const months = year * 12
  const growth = ((1 + SIP_MONTHLY_RATE) ** months - 1) / SIP_MONTHLY_RATE
  return { year, invested: SIP_MONTHLY * months, value: SIP_MONTHLY * growth * (1 + SIP_MONTHLY_RATE) }
})

export const formatLakh = (value: number): string => `₹${(value / 100_000).toFixed(1)} lakh`

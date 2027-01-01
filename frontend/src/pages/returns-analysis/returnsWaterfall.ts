import { X_KEY, type ChartSpec } from '@/pages/ai-canvas/chartSpec'

interface ReturnsParts {
  readonly investmentProfit: number
  readonly dividendIncome: number
  readonly interestIncome: number
  readonly investmentLoss: number
  readonly brokerFees: number
}

/**
 * The realised figures as waterfall steps: gains up, losses and fees down. The chart adds the net bar.
 * `short` names fit under phone-width bars, where the chart drops labels that would touch.
 */
export function returnsWaterfall(parts: ReturnsParts, short: boolean): ChartSpec {
  const steps: ReadonlyArray<readonly [string, number]> = [
    [short ? 'Gain' : 'Profit', parts.investmentProfit],
    [short ? 'Div.' : 'Dividends', parts.dividendIncome],
    [short ? 'Int.' : 'Interest', parts.interestIncome],
    [short ? 'Loss' : 'Losses', -parts.investmentLoss],
    ['Fees', -parts.brokerFees],
  ]
  return {
    title: 'Detailed Breakdown',
    chartType: 'waterfall',
    xKey: X_KEY,
    xLabel: 'Source',
    series: [{ key: 'change', label: 'Change' }],
    // A zero step draws nothing worth a column; the list beside the chart still shows it.
    data: steps.filter(([, change]) => change !== 0).map(([label, change]) => ({ [X_KEY]: label, change })),
    valueFormat: 'currency',
    source: 'ledger',
  }
}

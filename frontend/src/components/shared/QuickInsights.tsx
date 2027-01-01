import BehaviorSignals from './BehaviorSignals'
import ErrorState from './ErrorState'
import InsightCard from './InsightCard'
import LoadingSkeleton from './LoadingSkeleton'
import { useInsightGroups, type QuickInsightsProps } from './useInsightGroups'

export default function QuickInsights(props: QuickInsightsProps) {
  const { isLoading, isError, retry, moneyFlow, operating, signals, spending } = useInsightGroups(props)

  if (isLoading) {
    return (
      <div className="space-y-tile">
        <div className="ledger-band grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
          {Array.from({ length: 4 }, (_, i) => <LoadingSkeleton key={`s-${i}`} className="h-36 w-full" />)}
        </div>
        <div className="ledger-band grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
          {Array.from({ length: 4 }, (_, i) => <LoadingSkeleton key={`f-${i}`} className="h-28 w-full" />)}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <ErrorState
        title="Insights unavailable"
        message="We could not load the selected period's insights. No values have been replaced with zero."
        onRetry={retry}
        errorType="network"
        variant="inline"
      />
    )
  }

  return (
    <div className="space-y-tile">
      <section aria-labelledby="money-flow-heading">
        <div className="mb-3">
          <div className="flex items-center gap-3">
            <h3 id="money-flow-heading" className="ledger-meta text-text-secondary">
              Money flow
            </h3>
            <span className="h-px flex-1 bg-[var(--hairline-1)]" aria-hidden="true" />
          </div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Income, spending, and retained cash for this period.
          </p>
        </div>
        <div className="ledger-band grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]">
          {moneyFlow.map((item, index) => (
            <InsightCard key={item.title} item={item} index={index} emphasis />
          ))}
        </div>
      </section>

      {operating.length > 0 && (
        <section aria-labelledby="operating-position-heading">
          <div className="mb-3">
            <div className="flex items-center gap-3">
              <h3 id="operating-position-heading" className="ledger-meta text-text-secondary">
                Operating position
              </h3>
              <span className="h-px flex-1 bg-[var(--hairline-1)]" aria-hidden="true" />
            </div>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Liquidity, commitments, and short-term resilience.
            </p>
          </div>
          <div className="ledger-band grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
            {operating.map((item, index) => (
              <InsightCard key={item.title} item={item} index={index} stackBelowSm />
            ))}
          </div>
        </section>
      )}

      <BehaviorSignals signals={signals} spending={spending} />
    </div>
  )
}

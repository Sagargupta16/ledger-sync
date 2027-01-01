import type { ComponentType } from 'react'

import { ROUTES } from '@/constants'

import { BillsArt, GoalsArt, InvestmentArt, SpendingArt, TaxArt, type ArtProps } from './featureArt'
import { FeatureCard } from './FeatureCard'
import { HOME_MEASURE, HOME_SECTION, HOME_TITLE } from './homeButton'

interface Feature {
  readonly title: string
  readonly line: string
  readonly route: string
  readonly page: string
  readonly Art: ComponentType<ArtProps>
  readonly className: string
}

const FEATURES: readonly Feature[] = [
  {
    title: 'Know if you overspent',
    line: 'Your month against the 50/30/20 rule, with a limit for any category.',
    route: ROUTES.BUDGETS,
    page: 'Budgets',
    Art: SpendingArt,
    className: 'lg:col-span-2',
  },
  {
    title: 'Pick the cheaper tax regime',
    line: 'Old against new for your own salary, with TDS, advance tax and RSUs worked in.',
    route: ROUTES.TAX_PLANNING,
    page: 'Income Tax',
    Art: TaxArt,
    className: 'lg:col-span-4',
  },
  {
    title: 'See what your SIP becomes',
    line: 'Mutual funds, stocks, FDs, PPF and EPF, from what you hold to what it could grow into.',
    route: ROUTES.MUTUAL_FUND_PROJECTION,
    page: 'Projections',
    Art: InvestmentArt,
    className: 'sm:col-span-2 lg:col-span-2',
  },
  {
    title: 'Never miss a due date',
    line: 'Rent, card bills, SIPs and tax dates on one calendar.',
    route: ROUTES.BILL_CALENDAR,
    page: 'Bill Calendar',
    Art: BillsArt,
    className: 'lg:col-span-2',
  },
  {
    title: 'Watch a goal fill up',
    line: 'Set the amount and the date. Every rupee you save moves the arc.',
    route: ROUTES.GOALS,
    page: 'Goals',
    Art: GoalsArt,
    className: 'lg:col-span-2',
  },
]

interface FeaturesSectionProps {
  readonly isAuthenticated: boolean
  readonly onOpenFeature: (route: string) => void
}

export function FeaturesSection({ isAuthenticated, onOpenFeature }: FeaturesSectionProps) {
  return (
    <section id="features" className={HOME_SECTION}>
      <div className={`${HOME_MEASURE} py-14 sm:py-20`}>
        <h2 className={`max-w-3xl ${HOME_TITLE}`}>The questions money keeps asking you, answered.</h2>
        <p className="mt-4 max-w-xl text-pretty text-base leading-7 text-muted-foreground">
          Each card opens the page it shows. All figures here are sample data.
        </p>
        <ul className="mt-8 grid gap-tile sm:grid-cols-2 lg:grid-cols-6">
          {FEATURES.map(({ route, page, className, ...feature }, index) => (
            <FeatureCard
              key={route}
              {...feature}
              index={index}
              className={className}
              action={isAuthenticated ? `Open ${page}` : `See ${page} in demo`}
              onOpen={() => onOpenFeature(route)}
            />
          ))}
        </ul>
      </div>
    </section>
  )
}

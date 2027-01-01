import { useState, type ComponentProps } from 'react'

import ChartSection from '@/components/ui/ChartSection'
import ViewSwitch from '@/components/ui/ViewSwitch'

import { GrowthChart } from './GrowthChart'
import { ProjectionResults } from './ProjectionResults'

const VIEWS = [
  { value: 'path', label: 'Growth path' },
  { value: 'breakdown', label: 'Breakdown' },
] as const

type ProjectionView = (typeof VIEWS)[number]['value']

interface ProjectionCardProps {
  readonly path: ComponentProps<typeof GrowthChart>
  readonly breakdown: ComponentProps<typeof ProjectionResults>
}

/** One projection: its path over time, or what the end figure is made of. */
export function ProjectionCard({ path, breakdown }: ProjectionCardProps) {
  const [view, setView] = useState<ProjectionView>('path')
  return (
    <ChartSection
      titleId="projection-result-title"
      title="What it could become"
      description={view === 'path'
        ? 'Historical contributions and portfolio value with the selected projection scenario.'
        : 'What the projected value is made of.'}
      headerClassName="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      action={<ViewSwitch options={VIEWS} value={view} onChange={setView} />}
    >
      {view === 'path' ? <GrowthChart {...path} /> : <ProjectionResults {...breakdown} />}
    </ChartSection>
  )
}

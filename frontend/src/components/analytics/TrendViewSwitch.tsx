import ViewSwitch from '@/components/ui/ViewSwitch'

export type TrendView = 'heatmap' | 'lines'

const VIEWS = [
  { value: 'heatmap', label: 'Heatmap' },
  { value: 'lines', label: 'Lines' },
] as const

interface TrendViewSwitchProps {
  readonly view: TrendView
  readonly onChange: (view: TrendView) => void
}

/** Heatmap or lines, for the two spending trend cards. */
export default function TrendViewSwitch({ view, onChange }: TrendViewSwitchProps) {
  return <ViewSwitch options={VIEWS} value={view} onChange={onChange} />
}

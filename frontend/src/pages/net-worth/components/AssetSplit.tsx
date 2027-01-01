import SplitBar from '@/components/shared/SplitBar'
import { colors } from '@/constants/colors'
import { formatPercent } from '@/lib/formatters'

interface AssetSplitProps {
  readonly accounts: Record<string, { balance: number }>
  readonly getAccountType: (name: string) => string
}

/** The hues CATEGORY_CONFIG gives these groups, as var()s; money lent out is teal there when it is an asset. */
const GROUP_COLORS: Record<string, string> = {
  'Bank Accounts': colors.app.blue,
  Investments: colors.app.purple,
  'Cash & Wallets': colors.app.green,
  'Loans/Lended': colors.app.teal,
  'Credit Cards': colors.app.orange,
}

/** Share of each asset group in one bar, largest first; the table under it has the amounts. */
export default function AssetSplit({ accounts, getAccountType }: AssetSplitProps) {
  const totals = new Map<string, number>()
  for (const [name, { balance }] of Object.entries(accounts)) {
    if (balance < 0.01) continue
    const group = getAccountType(name)
    totals.set(group, (totals.get(group) ?? 0) + balance)
  }
  const groups = [...totals].sort((a, b) => b[1] - a[1])
  if (groups.length < 2) return null
  const whole = groups.reduce((sum, [, value]) => sum + value, 0)
  const parts = groups.map(([label, value]) => ({ label, value, fill: GROUP_COLORS[label] ?? colors.text.tertiary }))

  return (
    <div className="mb-4">
      <SplitBar parts={parts} height={28} />
      <ul aria-label="Share of assets by group" className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        {parts.map(({ label, value, fill }) => (
          <li key={label} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: fill }} />
            {label}
            <span className="font-semibold tabular-nums text-foreground">{formatPercent((value / whole) * 100)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

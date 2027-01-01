/**
 * Account Classifications section - drag-and-drop account categorization.
 */

import { motion } from 'motion/react'
import { Wallet, GripVertical } from 'lucide-react'
import { formatCurrency } from '@/lib/formatters'
import { ACCOUNT_TYPES } from '../types'
import { Section } from '../sectionPrimitives'

interface Props {
  index: number
  unclassifiedAccounts: string[]
  accountsByCategory: Record<string, string[]>
  balancesLoading: boolean
  balanceData: { accounts: Record<string, { balance: number }> } | undefined
  dragType: 'account' | null
  onDragStart: (item: string) => void
  onDragEnd: () => void
  onDropOnCategory: (category: string) => void
  onAssignAccount: (account: string, category: string) => void
  defaultCollapsed?: boolean
}

export default function AccountClassificationsSection({
  index,
  unclassifiedAccounts,
  accountsByCategory,
  balancesLoading,
  balanceData,
  dragType,
  onDragStart,
  onDragEnd,
  onDropOnCategory,
  onAssignAccount,
  defaultCollapsed = true,
}: Readonly<Props>) {
  const handleDragOver = (e: React.DragEvent) => e.preventDefault()

  return (
    <Section
      index={index}
      icon={Wallet}
      title="Account Classifications"
      description="Drag accounts between categories, or use each category menu"
      defaultCollapsed={defaultCollapsed}
    >
      {/* Unassigned accounts highlight */}
      {unclassifiedAccounts.length > 0 && (
        <div className="rounded-lg border border-app-yellow/30 bg-app-yellow/10 p-4">
          <p className="mb-1 text-sm font-medium text-warning-text">
            {unclassifiedAccounts.length}{' '}Unassigned Account{unclassifiedAccounts.length !== 1 && 's'}
          </p>
          <p className="text-xs text-muted-foreground mb-3">
            Drag a chip onto a category below, or pick a category from its dropdown.
          </p>
          <div className="flex flex-col gap-2">
            {unclassifiedAccounts.map((name) => (
              <div key={name} className="flex items-center gap-2">
                <motion.div
                  draggable
                  onDragStart={() => onDragStart(name)}
                  onDragEnd={onDragEnd}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex min-w-0 flex-1 cursor-move items-center gap-1.5 rounded-md border border-border bg-[var(--overlay-5)] px-3 py-1.5 transition-colors hover:bg-[var(--overlay-6)]"
                >
                  <GripVertical className="w-3 h-3 text-foreground/40 shrink-0" />
                  <span className="text-sm text-foreground truncate">{name}</span>
                  {!balancesLoading && (
                    <span className="text-xs text-muted-foreground tabular-nums ml-auto pl-1 shrink-0">
                      {formatCurrency(Math.abs(balanceData?.accounts[name]?.balance ?? 0))}
                    </span>
                  )}
                </motion.div>
                <select
                  id={`account-classification-${encodeURIComponent(name)}`}
                  aria-label={`Classify ${name}`}
                  value=""
                  onChange={(e) => {
                    if (e.target.value) onAssignAccount(name, e.target.value)
                  }}
                  className="ledger-control min-h-11 w-36 shrink-0 rounded-lg border border-border px-2 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="" className="bg-background">
                    Classify as...
                  </option>
                  {ACCOUNT_TYPES.map((category) => (
                    <option key={category} value={category} className="bg-background">
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Account type drop zones grid */}
      <div className="grid grid-cols-1 gap-tile sm:grid-cols-2 lg:grid-cols-3">
        {ACCOUNT_TYPES.map((category) => (
          <fieldset
            key={category}
            aria-label={`Drop zone for ${category} accounts`}
            onDragOver={handleDragOver}
            onDrop={() => onDropOnCategory(category)}
            className={`min-h-[140px] rounded-lg border-2 border-dashed p-3 transition-[background-color,border-color] ${
              dragType === 'account'
                ? 'border-primary/50 bg-primary/5'
                : 'border-border bg-[var(--overlay-1)]'
            }`}
          >
            <div className="mb-2 rounded-md border border-[var(--hairline-1)] bg-[var(--overlay-2)] px-3 py-1.5">
              <h4 className="text-xs font-semibold text-foreground">{category}</h4>
              <p className="text-[10px] text-foreground/70">
                {accountsByCategory[category]?.length || 0}{' '}
                {accountsByCategory[category]?.length === 1 ? 'account' : 'accounts'}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {accountsByCategory[category]?.map((name) => (
                <div
                  key={name}
                  className="min-w-0 rounded-lg border border-[var(--hairline-1)] bg-[var(--overlay-2)] p-2"
                >
                  <motion.div
                    draggable
                    onDragStart={() => onDragStart(name)}
                    onDragEnd={onDragEnd}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="flex min-w-0 cursor-move items-center gap-1 rounded-full border border-border bg-[var(--overlay-5)] px-2.5 py-1 transition-colors hover:bg-[var(--overlay-6)]"
                  >
                    <GripVertical className="h-2.5 w-2.5 shrink-0 text-foreground/30" />
                    <span className="truncate text-xs text-foreground">{name}</span>
                  </motion.div>
                  <select
                    id={`account-reclassification-${encodeURIComponent(name)}`}
                    aria-label={`Move ${name} to another category`}
                    value={category}
                    onChange={(event) => {
                      if (event.target.value !== category) {
                        onAssignAccount(name, event.target.value)
                      }
                    }}
                    className="ledger-control mt-2 min-h-11 w-full rounded-lg border border-border px-2 py-2 text-xs text-foreground focus:border-primary focus:outline-none lg:pointer-fine:min-h-10"
                  >
                    {ACCOUNT_TYPES.map((option) => (
                      <option key={option} value={option} className="bg-background">
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
              {(!accountsByCategory[category] || accountsByCategory[category].length === 0) && (
                <p className="text-xs text-text-tertiary py-3 w-full text-center">Drop here</p>
              )}
            </div>
          </fieldset>
        ))}
      </div>
    </Section>
  )
}

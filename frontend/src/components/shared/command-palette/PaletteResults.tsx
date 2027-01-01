import { ArrowRight, Receipt } from 'lucide-react'

import { formatCurrency, formatDate } from '@/lib/formatters'

import type {
  PageResult,
  PaletteResult,
  TransactionResult,
} from './paletteData'

interface PaletteResultsProps {
  results: PaletteResult[]
  query: string
  selectedIndex: number
  setSelectedIndex: (i: number) => void
  executeResult: (r: PaletteResult) => void
  listRef: React.RefObject<HTMLUListElement | null>
}

export function PaletteResults(props: Readonly<PaletteResultsProps>) {
  const { results, query, selectedIndex, setSelectedIndex, executeResult, listRef } = props

  return (
    <ul
      ref={listRef}
      className="flex-1 min-h-0 sm:max-h-[50vh] overflow-y-auto overflow-x-hidden py-2 scrollbar-none list-none m-0 p-0"
      aria-label="Search results"
    >
      {results.length === 0 && query.trim() !== '' && (
        <div className="px-5 py-8 text-center">
          <p className="text-sm text-text-tertiary">No results for "{query}"</p>
        </div>
      )}

      {results.some((r) => r.kind === 'page') && (
        <div>
          <div className="px-5 py-1.5 text-xs font-medium text-text-tertiary">
            Pages
          </div>
          {results
            .map((result, index) => ({ result, index }))
            .filter(({ result }) => result.kind === 'page')
            .map(({ result, index }) => {
              const page = (result as PageResult).entry
              const Icon = page.icon
              const isSelected = index === selectedIndex

              return (
                <li key={page.path} data-index={index}>
                  <button
                    type="button"
                    data-selected={isSelected}
                    className={`flex min-h-11 w-full cursor-pointer items-center gap-3 px-5 py-2.5 text-left transition-colors duration-150 ease-out ${
                      isSelected ? 'bg-[var(--overlay-4)]' : 'hover:bg-[var(--overlay-3)]'
                    }`}
                    onClick={() => executeResult(result)}
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    <div
                      className={`p-1.5 rounded-lg flex-shrink-0 ${
                        isSelected ? 'bg-app-blue/12' : 'bg-[var(--overlay-3)]'
                      }`}
                    >
                      <Icon
                        size={16}
                        className={isSelected ? 'text-app-blue' : 'text-text-secondary'}
                      />
                    </div>
                    <span
                      className={`flex-1 text-sm font-medium ${
                        isSelected ? 'text-foreground' : 'text-text-secondary'
                      }`}
                    >
                      {page.label}
                    </span>
                    {isSelected && <ArrowRight size={14} className="text-text-tertiary" />}
                  </button>
                </li>
              )
            })}
        </div>
      )}

      {results.some((r) => r.kind === 'transaction') && (
        <div>
          <div className="px-5 py-1.5 mt-1 text-xs font-medium text-text-tertiary">
            Transactions
          </div>
          {results
            .map((result, index) => ({ result, index }))
            .filter(({ result }) => result.kind === 'transaction')
            .map(({ result, index }) => {
              const tx = (result as TransactionResult).transaction
              const isSelected = index === selectedIndex
              const isIncome = tx.type === 'Income'
              const isTransfer = tx.type === 'Transfer'

              let iconBgClass = 'bg-[var(--overlay-3)]'
              if (isSelected) {
                if (isTransfer) iconBgClass = 'bg-app-teal/12'
                else iconBgClass = isIncome ? 'bg-app-green/12' : 'bg-app-red/12'
              }

              let iconClass = 'text-text-secondary'
              if (isSelected) {
                if (isTransfer) iconClass = 'text-app-teal'
                else iconClass = isIncome ? 'text-app-green' : 'text-app-red'
              }

              let amountClass = 'text-app-red'
              if (isTransfer) amountClass = 'text-app-teal'
              else if (isIncome) amountClass = 'text-app-green'

              let amountPrefix = '-'
              if (isTransfer) amountPrefix = ''
              else if (isIncome) amountPrefix = '+'

              return (
                <li key={tx.id} data-index={index}>
                  <button
                    type="button"
                    data-selected={isSelected}
                    className={`flex min-h-11 w-full cursor-pointer items-center gap-3 px-5 py-2.5 text-left transition-colors duration-150 ease-out ${
                      isSelected ? 'bg-[var(--overlay-4)]' : 'hover:bg-[var(--overlay-3)]'
                    }`}
                    onClick={() => executeResult(result)}
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    <div className={`p-1.5 rounded-lg flex-shrink-0 ${iconBgClass}`}>
                      <Receipt size={16} className={iconClass} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          isSelected ? 'text-foreground' : 'text-text-secondary'
                        }`}
                      >
                        {tx.note || tx.category}
                      </p>
                      <p className="text-xs truncate text-text-tertiary">
                        {formatDate(tx.date, { day: 'numeric', month: 'short', year: 'numeric' })} · {tx.category}
                        {tx.account ? ` · ${tx.account}` : ''}
                      </p>
                    </div>
                    <span className={`text-sm font-semibold flex-shrink-0 ${amountClass}`}>
                      {amountPrefix}
                      {formatCurrency(Math.abs(tx.amount))}
                    </span>
                  </button>
                </li>
              )
            })}
        </div>
      )}
    </ul>
  )
}

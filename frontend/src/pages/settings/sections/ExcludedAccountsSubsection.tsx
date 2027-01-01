/**
 * Excluded Accounts sub-section within Advanced settings.
 */

import { EyeOff } from 'lucide-react'
import type { LocalPrefs, LocalPrefKey } from '../types'
import { Toggle } from '../sectionPrimitives'

interface Props {
  accounts: string[]
  excludedAccounts: string[]
  updateLocalPref: <K extends LocalPrefKey>(key: K, value: LocalPrefs[K]) => void
}

export default function ExcludedAccountsSubsection({
  accounts,
  excludedAccounts,
  updateLocalPref,
}: Readonly<Props>) {
  const toggleExcludedAccount = (account: string) => {
    const isExcluded = excludedAccounts.includes(account)
    updateLocalPref(
      'excluded_accounts',
      isExcluded ? excludedAccounts.filter((a) => a !== account) : [...excludedAccounts, account],
    )
  }

  // The balances endpoint omits excluded accounts, so a saved exclusion drops out
  // of `accounts`; union it in or the account could never be re-included.
  const allNames = [...new Set([...accounts, ...excludedAccounts])].sort((a, b) =>
    a.localeCompare(b),
  )

  return (
    <div className="pt-4 border-t border-border space-y-3">
      <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
        <EyeOff className="w-4 h-4 text-primary" />
        Excluded Accounts
        {excludedAccounts.length > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-app-yellow/20 text-app-yellow">
            {excludedAccounts.length}
          </span>
        )}
      </h3>
      <p className="text-xs text-muted-foreground">
        Excluded accounts are hidden from analytics and reporting.
      </p>
      {allNames.length === 0 ? (
        <p className="text-sm text-muted-foreground">No accounts found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
          {allNames.map((account) => {
            const isExcluded = excludedAccounts.includes(account)
            return (
              <div
                key={account}
                className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-[var(--overlay-2)]"
              >
                <span
                  className={`flex-1 truncate text-sm ${
                    isExcluded ? 'text-muted-foreground line-through' : 'text-foreground'
                  }`}
                >
                  {account}
                </span>
                <Toggle
                  checked={isExcluded}
                  onChange={() => toggleExcludedAccount(account)}
                  id={`excluded-account-${encodeURIComponent(account)}`}
                  aria-label={`${isExcluded ? 'Include' : 'Exclude'} ${account}`}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

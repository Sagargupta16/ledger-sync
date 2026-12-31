import { useState } from 'react'

export type DashboardView = 'tiles' | 'full'

const STORAGE_KEY = 'ledger-sync-dashboard-view'

function readView(): DashboardView {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === 'full' ? 'full' : 'tiles'
  } catch {
    return 'tiles'
  }
}

/** Which Dashboard is shown. A device preference, like theme and motion. */
export function useDashboardView(): readonly [DashboardView, (view: DashboardView) => void] {
  const [view, setView] = useState(readView)
  const choose = (next: DashboardView) => {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, next)
    } catch {
      // The choice still holds for this visit when storage is unavailable.
    }
    setView(next)
  }
  return [view, choose]
}

import { useState } from 'react'

type SidebarMode = 'rail' | 'names'

const STORAGE_KEY = 'ledger-sync-sidebar'

function readMode(): SidebarMode {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === 'names' ? 'names' : 'rail'
  } catch {
    return 'rail'
  }
}

/** Desktop navigation as icons or with names. A device preference, like theme and motion. */
export function useSidebarMode(): readonly [SidebarMode, (mode: SidebarMode) => void] {
  const [mode, setMode] = useState(readMode)
  const choose = (next: SidebarMode) => {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, next)
    } catch {
      // The choice still holds for this visit when storage is unavailable.
    }
    setMode(next)
  }
  return [mode, choose]
}

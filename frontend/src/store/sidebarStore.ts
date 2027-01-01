import { create } from 'zustand'

/** Desktop navigation as an icon rail, or as a list with every page's name. */
export type SidebarMode = 'rail' | 'names'

/** Each window size remembers its own choice: names fit a full screen, icons a small window. */
const MODE_KEYS = { wide: 'ledger-sync-sidebar-wide', compact: 'ledger-sync-sidebar' } as const
const CLOSED_KEY = 'ledger-sync-sidebar-closed'

type Size = keyof typeof MODE_KEYS

function read(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    globalThis.localStorage?.setItem(key, value)
  } catch {
    // The choice still holds for this visit when storage is unavailable.
  }
}

function readMode(size: Size): SidebarMode {
  const stored = read(MODE_KEYS[size])
  if (stored === 'names' || stored === 'rail') return stored
  return size === 'wide' ? 'names' : 'rail'
}

interface SidebarState {
  size: Size
  modes: Record<Size, SidebarMode>
  setMode: (mode: SidebarMode) => void
  /** Titles of the groups folded shut in the list with names. */
  closed: readonly string[]
  toggleSection: (title: string) => void
}

const wideQuery = globalThis.window?.matchMedia?.('(min-width: 90rem)')
const sizeOf = (wide: boolean): Size => (wide ? 'wide' : 'compact')

export const useSidebarStore = create<SidebarState>((set, get) => ({
  size: sizeOf(wideQuery?.matches ?? false),
  modes: { wide: readMode('wide'), compact: readMode('compact') },
  setMode: (mode) => {
    const { size, modes } = get()
    write(MODE_KEYS[size], mode)
    set({ modes: { ...modes, [size]: mode } })
  },
  closed: read(CLOSED_KEY)?.split('|').filter(Boolean) ?? [],
  toggleSection: (title) => {
    const { closed } = get()
    const next = closed.includes(title) ? closed.filter((item) => item !== title) : [...closed, title]
    write(CLOSED_KEY, next.join('|'))
    set({ closed: next })
  },
}))

wideQuery?.addEventListener?.('change', (event) => useSidebarStore.setState({ size: sizeOf(event.matches) }))

/** What the desktop shows now. Below `lg` the list is a drawer whatever this says. */
export const useSidebarMode = (): SidebarMode => useSidebarStore((state) => state.modes[state.size])

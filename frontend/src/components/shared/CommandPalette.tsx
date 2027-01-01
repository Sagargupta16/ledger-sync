import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { Search } from 'lucide-react'

import { ROUTES } from '@/constants'
import { useDebounce } from '@/hooks/useDebounce'
import { transactionsService } from '@/services/api/transactions'

import { PaletteResults } from './command-palette/PaletteResults'
import {
  PAGE_ENTRIES,
  fuzzyMatch,
  overlayVariants,
  panelVariants,
  type PaletteResult,
} from './command-palette/paletteData'

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const navigate = useNavigate()

  const close = useCallback(() => {
    setIsOpen(false)
    setQuery('')
    setSelectedIndex(0)
  }, [])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setIsOpen((prev) => {
          if (prev) {
            setQuery('')
            setSelectedIndex(0)
            return false
          }
          setQuery('')
          setSelectedIndex(0)
          return true
        })
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const handler = () => {
      setIsOpen(true)
      setQuery('')
      setSelectedIndex(0)
    }
    document.addEventListener('open-command-palette', handler)
    return () => document.removeEventListener('open-command-palette', handler)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const opener = document.activeElement
    requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [isOpen])

  // aria-modal promises the page behind is out of reach, so Tab and Shift+Tab
  // cycle inside the panel. Listening on the document also catches focus that
  // left the panel (a click on its padding), pulling it back on the next Tab.
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      const panel = panelRef.current
      if (e.key !== 'Tab' || !panel) return
      const controls = Array.from(
        panel.querySelectorAll<HTMLElement>('input:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
      )
      const first = controls[0]
      const last = controls.at(-1)
      const active = document.activeElement
      if (!first || !last) {
        e.preventDefault()
      } else if (!panel.contains(active)) {
        e.preventDefault()
        const entry = e.shiftKey ? last : first
        entry.focus()
      } else if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen])

  const deferredQuery = useDeferredValue(query)
  // Debounce before the queryKey: useDeferredValue only defers re-rendering,
  // it does NOT coalesce fetches -- without this, every keystroke minted a new
  // queryKey and fired a server search request per key. 300ms trailing-edge
  // debounce (same pattern as TransactionFilters) bounds it to ~1 per pause.
  const debouncedQuery = useDebounce(deferredQuery, 300)
  const q = debouncedQuery.trim()
  // Pages are filtered locally, so they follow every keystroke; only the server
  // search waits on the debounce. Otherwise Enter right after typing would open
  // the previous query's first page.
  const liveQuery = query.trim()

  // Transaction matches come from the server-side search endpoint (note /
  // category / account, top 5) instead of filtering the full ledger in the
  // browser. Only runs while the palette is open with a non-empty query.
  // keepPreviousData holds the previous matches on screen while the next
  // fetch resolves, so the Transactions section doesn't flicker empty.
  const { data: txMatches = [], isError: txSearchError } = useQuery({
    queryKey: ['command-palette-search', q],
    queryFn: () => transactionsService.getTransactions({ query: q, limit: 5 }),
    enabled: isOpen && q.length > 0,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })

  const results: PaletteResult[] = useMemo(() => {
    const items: PaletteResult[] = []

    if (!liveQuery) {
      for (const entry of PAGE_ENTRIES) {
        items.push({ kind: 'page', entry })
      }
      return items
    }

    for (const entry of PAGE_ENTRIES) {
      const matchesLabel = fuzzyMatch(entry.label, liveQuery)
      const matchesKeyword = entry.keywords.some((kw) => fuzzyMatch(kw, liveQuery))
      if (matchesLabel || matchesKeyword) {
        items.push({ kind: 'page', entry })
      }
    }

    for (const transaction of txMatches.slice(0, 5)) {
      items.push({ kind: 'transaction', transaction })
    }

    return items
  }, [liveQuery, txMatches])

  // The error belongs to the query on screen only once the debounce has caught up.
  const showTxSearchError = txSearchError && q === liveQuery

  const executeResult = useCallback(
    (result: PaletteResult) => {
      // `void navigate(...)`: typed `void | Promise<void>` by react-router but
      // returns undefined under BrowserRouter (App.tsx), and closing the
      // palette below does not depend on the transition resolving.
      if (result.kind === 'page') {
        void navigate(result.entry.path)
      } else {
        // The page has no by-id filter: search for the note, else show the category.
        const { note, category } = result.transaction
        const params = new URLSearchParams(note ? { query: note } : { category })
        void navigate(`${ROUTES.TRANSACTIONS}?${params}`)
      }
      close()
    },
    [navigate, close],
  )

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown': {
          e.preventDefault()
          setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0))
          break
        }
        case 'ArrowUp': {
          e.preventDefault()
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1))
          break
        }
        case 'Enter': {
          // A focused result button already opens itself on Enter.
          if (document.activeElement instanceof HTMLButtonElement) break
          e.preventDefault()
          if (results[selectedIndex]) {
            executeResult(results[selectedIndex])
          }
          break
        }
        case 'Escape': {
          e.preventDefault()
          close()
          break
        }
      }
    },
    [results, selectedIndex, executeResult, close],
  )

  useEffect(() => {
    if (!isOpen) return
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, handleKeyDown])

  useEffect(() => {
    if (!listRef.current) return
    const selectedEl = listRef.current.querySelector(`[data-index="${selectedIndex}"]`)
    selectedEl?.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex])

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] sm:pt-[15vh] px-4"
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          transition={{ duration: 0.15, ease: 'easeOut' }}
        >
          <motion.div
            className="absolute inset-0 bg-[var(--modal-backdrop)]"
            onClick={close}
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            className="relative flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-[var(--hairline-2)] bg-surface-dropdown shadow-[var(--glass-shadow-strong)]"
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--hairline-2)]">
              <Search
                size={20}
                className="flex-shrink-0 text-app-blue"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSelectedIndex(0)
                }}
                placeholder="Search pages, transactions..."
                className="min-h-11 flex-1 rounded-full bg-transparent px-3 text-base text-foreground outline-none placeholder:text-text-quaternary"
                aria-label="Search pages and transactions"
                autoComplete="off"
                spellCheck={false}
              />
              <kbd className="hidden sm:flex pointer-coarse:hidden items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--overlay-3)] border border-[var(--hairline-2)] text-xs font-medium text-text-tertiary">
                ESC
              </kbd>
            </div>

            {/* A failed search is not "no results": blank the query so the list
                shows no empty-state text and say what failed instead. */}
            <PaletteResults
              results={results}
              query={showTxSearchError ? '' : query}
              selectedIndex={selectedIndex}
              setSelectedIndex={setSelectedIndex}
              executeResult={executeResult}
              listRef={listRef}
            />

            {showTxSearchError && (
              <p role="alert" className="border-t border-[var(--hairline-2)] px-5 py-3 text-xs text-app-red">
                Transaction search failed, so only pages are listed. Try again in a moment.
              </p>
            )}

            <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--hairline-2)] bg-[var(--overlay-2)] pointer-coarse:hidden">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1 text-xs text-text-tertiary">
                  <kbd className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--overlay-3)] border border-[var(--hairline-2)] text-[10px] text-text-tertiary">
                    ↑
                  </kbd>
                  <kbd className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--overlay-3)] border border-[var(--hairline-2)] text-[10px] text-text-tertiary">
                    ↓
                  </kbd>
                  <span className="ml-1">Navigate</span>
                </span>
                <span className="flex items-center gap-1 text-xs text-text-tertiary">
                  <kbd className="inline-flex items-center justify-center px-1.5 h-5 rounded-full bg-[var(--overlay-3)] border border-[var(--hairline-2)] text-[10px] text-text-tertiary">
                    ↵
                  </kbd>
                  <span className="ml-1">Open</span>
                </span>
              </div>
              <span className="flex items-center gap-1 text-xs text-text-quaternary">
                <span>Ctrl K to toggle</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

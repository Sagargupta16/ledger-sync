import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router'
import { motion, AnimatePresence } from 'motion/react'
import { Bell, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { ROUTES } from '@/constants'
import { cn } from '@/lib/cn'
import { sessionIdentity } from '@/lib/session'
import { RECURRING_COMMITMENTS_PARAMS } from '@/hooks/api/recurringCommitmentsParams'
import { useBudgets, useAnomalies, useAnomalyCounts, useRecurringTransactions } from '@/hooks/api/useAnalyticsV2'
import { useAuthStore } from '@/store/authStore'
import {
  type Notification,
  type NotificationType,
  budgetNotifications,
  anomalyNotifications,
  upcomingNotifications,
  dismissedStorageKey,
  loadDismissed,
  saveDismissed,
  getSeverityColor,
  relativeTime,
  groupConfig,
  groupOrder,
} from './notificationData'

// ---------------------------------------------------------------------------
// Severity dot
// ---------------------------------------------------------------------------

function SeverityDot({ severity }: Readonly<{ severity: Notification['severity'] }>) {
  const color = getSeverityColor(severity)
  return (
    <span
      className="inline-block w-2 h-2 rounded-full flex-shrink-0"
      style={{ backgroundColor: color }}
    />
  )
}

// ---------------------------------------------------------------------------
// Empty panel
// ---------------------------------------------------------------------------

/** A failed or unfinished fetch reads as empty lists, which must not show the all-clear. */
function emptyView(failed: boolean, loading: boolean) {
  if (failed) {
    return {
      title: "Couldn't load notifications",
      hint: 'Budgets, anomalies or bills did not load.',
      bgClass: 'bg-app-red/10',
      colorClass: 'text-app-red',
    }
  }
  if (loading) {
    return {
      title: 'Loading notifications',
      hint: 'Checking budgets, anomalies and bills',
      bgClass: 'bg-[var(--overlay-2)]',
      colorClass: 'text-muted-foreground',
    }
  }
  return {
    title: 'All caught up!',
    hint: 'No new notifications',
    bgClass: 'bg-app-green/10',
    colorClass: 'text-app-green',
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/** `align` is the side of the bell the panel lines up with. */
export default function NotificationCenter({ align = 'end' }: Readonly<{ align?: 'start' | 'end' }>) {
  const [isOpen, setIsOpen] = useState(false)
  // AppLayout is keyed by user, so this remounts (and reloads) per identity.
  const storageKey = useAuthStore((state) => dismissedStorageKey(sessionIdentity(state)))
  const [dismissed, setDismissed] = useState<Set<string>>(() => loadDismissed(storageKey))
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Fetch data
  const budgetsQuery = useBudgets({ active_only: true })
  const anomaliesQuery = useAnomalies({ include_reviewed: false })
  // The envelope count, not the row list: rows stop at the handler's limit
  // (50), so a badge counting them under-reports -- the Sidebar reads the same.
  const anomalyCountQuery = useAnomalyCounts({ include_reviewed: false })
  // "Upcoming Payment" only makes sense for something owed on a date, so
  // habit rows are excluded -- nobody needs a reminder that lunch is due. The
  // shared params (min_confidence 0) are the Dashboard's and Sidebar's cache
  // entry; omitting min_confidence applied the backend default of 50.
  const recurringQuery = useRecurringTransactions(RECURRING_COMMITMENTS_PARAMS)
  const { data: budgets = [] } = budgetsQuery
  const { data: anomalies = [] } = anomaliesQuery
  const anomalyCount = anomalyCountQuery.data?.count ?? 0
  const { data: recurring = [] } = recurringQuery
  const queries = [budgetsQuery, anomaliesQuery, anomalyCountQuery, recurringQuery]

  // Build notifications
  const notifications = useMemo(() => {
    const all = [
      ...budgetNotifications(budgets),
      ...anomalyNotifications(anomalies),
      ...upcomingNotifications(recurring),
    ]
    return all.filter((n) => !dismissed.has(n.id))
  }, [budgets, anomalies, recurring, dismissed])

  const grouped = useMemo(() => {
    const map = new Map<NotificationType, Notification[]>()
    for (const n of notifications) {
      const list = map.get(n.type) ?? []
      list.push(n)
      map.set(n.type, list)
    }
    return map
  }, [notifications])

  // Unreviewed anomalies past the row list's limit: counted in the badge and
  // the Anomalies group so neither caps at 50, and reachable through a link
  // since there is no row to show (or dismiss) for them here.
  const hiddenAnomalies = Math.max(0, anomalyCount - anomalies.length)
  const totalCount = notifications.length + hiddenAnomalies

  // Dismiss handler
  const handleDismiss = useCallback(
    (id: string) => {
      setDismissed((prev) => {
        const next = new Set(prev)
        next.add(id)
        saveDismissed(storageKey, next)
        return next
      })
    },
    [storageKey],
  )

  const handleDismissAll = useCallback(() => {
    setDismissed((prev) => {
      const next = new Set(prev)
      for (const n of notifications) next.add(n.id)
      saveDismissed(storageKey, next)
      return next
    })
  }, [notifications, storageKey])

  // Click-outside handler
  useEffect(() => {
    if (!isOpen) return
    function handleClick(e: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [isOpen])

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isOpen])

  const unreadSuffix = totalCount > 0 ? ` (${totalCount} unread)` : ''
  const empty = emptyView(
    queries.some((query) => query.isError),
    queries.some((query) => query.isPending),
  )

  return (
    <div className="relative">
      {/* Bell button */}
      <Button
        ref={buttonRef}
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen((v) => !v)}
        className={cn(
          'relative size-11 p-0 text-text-tertiary lg:pointer-fine:size-9 lg:pointer-fine:min-h-9 lg:pointer-fine:min-w-9',
          isOpen && 'bg-[var(--overlay-4)] text-foreground',
        )}
        title="Notifications"
        aria-label={`Notifications${unreadSuffix}`}
        aria-expanded={isOpen}
      >
        <Bell size={18} aria-hidden="true" />
        {totalCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-app-red px-0.5 text-[9px] font-bold text-destructive-foreground"
          >
            {totalCount > 9 ? '9+' : totalCount}
          </span>
        )}
      </Button>

      {/* Dropdown panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={panelRef}
            aria-label="Notifications panel"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={cn(
              align === 'start' ? 'left-0' : 'right-0',
              'absolute top-full z-50 mt-2 max-h-[70vh] w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-lg',
              'border border-[var(--hairline-2)] bg-surface-dropdown shadow-[var(--glass-shadow-strong)]',
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Bell size={16} className="text-app-blue" />
                <span className="text-sm font-semibold text-foreground">
                  Notifications
                </span>
                {totalCount > 0 && (
                  <span className="rounded-full bg-app-blue/10 px-1.5 py-0.5 text-[10px] font-bold text-app-blue">
                    {totalCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {totalCount > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDismissAll}
                    className="px-2 text-[11px] text-muted-foreground"
                  >
                    Clear all
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  className="size-11 p-0 text-muted-foreground lg:pointer-fine:size-8 lg:pointer-fine:min-h-8 lg:pointer-fine:min-w-8"
                  aria-label="Close notifications"
                >
                  <X size={14} aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Notification list */}
            <ul className="m-0 max-h-[calc(70vh-48px)] list-none overflow-y-auto p-0 scrollbar-none">
              {totalCount === 0 ? (
                <li className="flex flex-col items-center justify-center py-12 px-4">
                  <div className={cn('mb-3 rounded-full p-3.5', empty.bgClass)}>
                    <Bell size={24} className={empty.colorClass} />
                  </div>
                  <p className="text-sm font-medium text-foreground">{empty.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {empty.hint}
                  </p>
                </li>
              ) : (
                groupOrder.map((type) => {
                  const items = grouped.get(type) ?? []
                  const hidden = type === 'anomaly' ? hiddenAnomalies : 0
                  if (items.length === 0 && hidden === 0) return null
                  const config = groupConfig[type]
                  const GroupIcon = config.icon

                  return (
                    <li key={type} className="py-1">
                      {/* Group header */}
                      <div className="flex items-center gap-2 px-4 py-2">
                        <div className={cn('p-1 rounded-full', config.bgClass)}>
                          <GroupIcon size={12} className={config.colorClass} />
                        </div>
                        <span className="tabular-nums text-xs font-medium text-text-tertiary">
                          {config.label}
                        </span>
                        <span
                          className={cn('ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full', config.bgClass, config.colorClass)}
                        >
                          {items.length + hidden}
                        </span>
                      </div>

                      {/* Items */}
                      <ul className="m-0 list-none p-0">
                        {items.map((item) => (
                          <motion.li
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.2 }}
                            className="group mx-2 mb-1 rounded-lg border border-transparent px-3 py-2.5 transition-colors hover:border-[var(--hairline-1)] hover:bg-[var(--overlay-2)] focus-within:border-[var(--hairline-2)]"
                          >
                            <div className="flex items-start gap-2.5">
                              <SeverityDot severity={item.severity} />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-foreground leading-snug">
                                  {item.message}
                                </p>
                                {item.timestamp && (
                                  <p className="text-[10px] text-muted-foreground mt-0.5">
                                    {relativeTime(item.timestamp)}
                                  </p>
                                )}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDismiss(item.id)
                                }}
                                className="size-11 shrink-0 p-0 text-muted-foreground opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100 lg:pointer-fine:size-8 lg:pointer-fine:min-h-8 lg:pointer-fine:min-w-8"
                                aria-label={`Dismiss: ${item.message}`}
                              >
                                <X size={12} aria-hidden="true" />
                              </Button>
                            </div>
                          </motion.li>
                        ))}
                        {hidden > 0 && (
                          <li className="mx-2 mb-1">
                            <Link
                              to={ROUTES.ANOMALIES}
                              onClick={() => setIsOpen(false)}
                              className="flex min-h-11 items-center rounded-lg px-3 py-2.5 text-xs font-medium text-app-blue transition-colors hover:bg-[var(--overlay-2)]"
                            >
                              {hidden} more to review on the Anomalies page
                            </Link>
                          </li>
                        )}
                      </ul>
                    </li>
                  )
                })
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

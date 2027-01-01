import { useCallback, useMemo, useRef, useState } from 'react'

import { useQueryClient } from '@tanstack/react-query'
import { Menu, Search, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'

import NotificationCenter from '@/components/shared/NotificationCenter'
import ProfileModal from '@/components/shared/ProfileModal'
import { getProfileInitials } from '@/components/shared/profileModalUtils'
import { Button } from '@/components/ui'
import { useIsAdmin } from '@/hooks/api/useAdminStats'
import { useLogout } from '@/hooks/api/useAuth'
import { cn } from '@/lib/cn'
import { exitDemoMode } from '@/lib/demo'
import { useAuthStore } from '@/store/authStore'
import { useDemoStore } from '@/store/demoStore'
import { useSidebarMode, useSidebarStore } from '@/store/sidebarStore'

import AskAiButton from '../AskAiButton'

import BrandHeader from './BrandHeader'
import { visibleSections } from './navConfig'
import NavRail from './NavRail'
import type { RailAccountInfo } from './RailAccount'
import SidebarFooter from './SidebarFooter'
import SidebarNav from './SidebarNav'
import { useDrawerFocusTrap } from './useDrawerFocusTrap'
import { useNavBadges } from './useNavBadges'

/** Desktop gets the list with names on a full screen and the icon rail in a smaller window; below lg the list is a drawer. */
export default function Sidebar() {
  const mode = useSidebarMode()
  const setMode = useSidebarStore((state) => state.setMode)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const { pathname } = useLocation()
  const [drawerPathname, setDrawerPathname] = useState(pathname)
  if (drawerPathname !== pathname) {
    // Navigation from the search palette or Back leaves the drawer's own links
    // untouched, so a route change is the signal to close it.
    setDrawerPathname(pathname)
    setIsMobileOpen(false)
  }
  const mobileToggleRef = useRef<HTMLButtonElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)

  const user = useAuthStore((state) => state.user)
  const isDemoMode = useDemoStore((state) => state.isDemoMode)
  const logout = useLogout()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const badgeCounts = useNavBadges()
  const isAdmin = useIsAdmin()
  const sections = useMemo(() => visibleSections(isAdmin), [isAdmin])

  const closeMobile = useCallback(() => {
    setIsMobileOpen(false)
    globalThis.requestAnimationFrame(() => mobileToggleRef.current?.focus())
  }, [])

  const openSearch = useCallback(() => {
    setIsMobileOpen(false)
    document.dispatchEvent(new CustomEvent('open-command-palette'))
  }, [])

  const handleSignOut = () => {
    if (isDemoMode) {
      exitDemoMode(queryClient, navigate)
      return
    }
    // Block body + `void`: the mutate callback must return void, and navigate
    // is typed `void | Promise<void>` (returns undefined under BrowserRouter).
    // useLogout clears client state in both onSuccess and onError, so a failed
    // logout is not silently dropped here.
    logout.mutate(undefined, { onSuccess: () => { void navigate('/') } })
  }

  const displayUser = isDemoMode
    ? { full_name: 'Demo workspace', email: 'Explore sample data' }
    : user
  const account: RailAccountInfo = {
    name: displayUser?.full_name || 'Ledger Sync user',
    email: displayUser?.email || 'Personal workspace',
    initials: getProfileInitials(displayUser?.full_name, displayUser?.email),
    isDemo: isDemoMode,
    signingOut: logout.isPending,
    onOpenProfile: () => setShowProfile(true),
    onSignOut: handleSignOut,
  }

  useDrawerFocusTrap(isMobileOpen && !showProfile, sidebarRef, mobileToggleRef, closeMobile)

  return (
    <>
      {mode === 'rail' && (
        <NavRail sections={sections} badgeCounts={badgeCounts} account={account} onExpand={() => setMode('names')} />
      )}

      <Button
        ref={mobileToggleRef}
        type="button"
        variant="secondary"
        size="md"
        onClick={() => {
          if (isMobileOpen) closeMobile()
          else setIsMobileOpen(true)
        }}
        className="fixed z-50 size-11 p-0 lg:hidden"
        style={{
          top: 'calc(env(safe-area-inset-top, 0px) + 0.375rem)',
          left: 'calc(env(safe-area-inset-left, 0px) + 0.625rem)',
        }}
        aria-label={isMobileOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isMobileOpen}
        aria-controls="workspace-navigation"
      >
        {isMobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
      </Button>

      <aside
        ref={sidebarRef}
        id="workspace-navigation"
        aria-label="Workspace navigation"
        className={cn(
          'ink-surface',
          // The drawer grows by the left inset and pads it, so a landscape
          // iPhone keeps the nav clear of the notch; pb-safe lifts the profile
          // row above the home indicator.
          'fixed top-0 z-40 h-dvh w-[calc(15rem+env(safe-area-inset-left,0px))] rounded-r-3xl border-r pl-safe transition-[translate,opacity,visibility] duration-300 ease-[var(--ease-cinematic)]',
          mode === 'rail'
            ? 'lg:hidden'
            : 'lg:visible lg:static lg:z-30 lg:my-3 lg:ml-3 lg:h-auto lg:w-60 lg:shrink-0 lg:translate-x-0 lg:rounded-3xl lg:border lg:shadow-[var(--glass-shadow-ultra)] lg:starting:-translate-x-7 lg:starting:opacity-0',
          // `invisible` (not only the off-screen translate) keeps the closed
          // drawer's links out of the tab order and accessibility tree.
          isMobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className="flex h-full flex-col pt-safe pb-safe">
          <BrandHeader onCollapse={() => setMode('rail')} />
          <div className="flex items-center gap-1 px-2.5 pt-2.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={openSearch}
              className="min-w-0 flex-1 justify-start rounded-full px-3 text-xs text-text-tertiary hover:text-foreground"
              aria-label="Search workspace"
            >
              <Search className="size-3.5 shrink-0" />
              <span className="flex-1 truncate text-left">Search</span>
              <kbd className="rounded border border-[var(--hairline-2)] px-1 py-0.5 text-[10px] pointer-coarse:hidden">
                Ctrl K
              </kbd>
            </Button>
            {/* The header's actions live here while the names are shown; a phone keeps its header. */}
            {mode === 'names' && (
              <div className="hidden items-center lg:flex">
                <AskAiButton iconOnly />
                {!isDemoMode && <NotificationCenter align="start" />}
              </div>
            )}
          </div>
          <SidebarNav sections={sections} badgeCounts={badgeCounts} onNavigate={closeMobile} />
          <SidebarFooter account={account} profileOpen={showProfile} onNavigate={closeMobile} />
        </div>
      </aside>

      {isMobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 m-0 w-full cursor-default appearance-none border-none bg-[var(--modal-backdrop)] p-0 lg:hidden"
          onClick={closeMobile}
        />
      )}

      <ProfileModal open={showProfile} onOpenChange={setShowProfile} />
    </>
  )
}

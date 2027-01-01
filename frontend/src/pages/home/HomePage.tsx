import { useState } from 'react'
import { useNavigate } from 'react-router'

import { useQueryClient } from '@tanstack/react-query'
import { Heart } from 'lucide-react'

import { AuthModal } from '@/components/shared/AuthModal'
import { ROUTES } from '@/constants'
import { enterDemoMode } from '@/lib/demo'
import { useAuthStore } from '@/store/authStore'

import { AskSection } from './components/AskSection'
import { ClosingSection } from './components/ClosingSection'
import { FeaturesSection } from './components/FeaturesSection'
import { Hero } from './components/Hero'
import { HomeHeader } from './components/HomeHeader'
import { HowSection } from './components/HowSection'
import { PrivacySection } from './components/PrivacySection'
import { QuestionsSection } from './components/QuestionsSection'

export default function HomePage() {
  const [showAuthModal, setShowAuthModal] = useState(false)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const handleGetStarted = () => {
    if (isAuthenticated) {
      // navigate is typed `void | Promise<void>` but returns undefined under
      // BrowserRouter (App.tsx); nothing waits on the transition.
      void navigate(ROUTES.DASHBOARD)
    } else {
      setShowAuthModal(true)
    }
  }

  const handleTryDemo = () => enterDemoMode(queryClient, navigate)

  const handleOpenFeature = (route: string) => {
    if (isAuthenticated) {
      void navigate(route)
      return
    }
    // enterDemoMode replaces "/" with the dashboard; replacing again in the same
    // tick lands on the page the card describes, with no extra history entry.
    enterDemoMode(queryClient, navigate)
    void navigate(route, { replace: true })
  }

  const handleFinalCta = () => {
    if (isAuthenticated) {
      void navigate(ROUTES.UPLOAD)
    } else {
      setShowAuthModal(true)
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <HomeHeader isAuthenticated={isAuthenticated} onSignIn={() => setShowAuthModal(true)} />

      <main>
        <Hero
          isAuthenticated={isAuthenticated}
          onGetStarted={handleGetStarted}
          onTryDemo={handleTryDemo}
          onOpenFlow={() => handleOpenFeature(ROUTES.INCOME_EXPENSE_FLOW)}
        />
        <AskSection isAuthenticated={isAuthenticated} onOpen={handleGetStarted} />
        <FeaturesSection isAuthenticated={isAuthenticated} onOpenFeature={handleOpenFeature} />
        <HowSection />
        <PrivacySection />
        <QuestionsSection />
        <ClosingSection
          isAuthenticated={isAuthenticated}
          onStart={handleFinalCta}
          onTryDemo={handleTryDemo}
        />

        <footer
          className="pt-4 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]"
        >
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <p className="inline-flex items-center justify-center gap-1.5 text-sm text-text-tertiary">
              Made with
              <Heart className="size-4 fill-app-red text-app-red" aria-label="love" />
              for better financial management
            </p>
          </div>
        </footer>
      </main>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>
  )
}

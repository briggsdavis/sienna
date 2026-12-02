import { useEffect, useLayoutEffect } from "react"
import { Outlet, useLocation, useMatch } from "react-router"
import { CartButton, CartDrawer } from "@/components/cart"
import { EditModeProvider, EditToolbar } from "@/components/editable"
import { Footer } from "@/components/layout/footer"
import { Nav } from "@/components/layout/nav"
import { ScrollProgress } from "@/components/layout/scroll-progress"
import { ConsentBanner, MarketingPopup } from "@/components/marketing"
import { useButtonReveal } from "@/hooks/use-button-reveal"
import { useSmoothWheelScroll } from "@/hooks/use-smooth-wheel-scroll"
import { useViewportHeight } from "@/hooks/use-viewport-height"
import { usePageTracking } from "@/lib/analytics"
import { CartProvider } from "@/lib/cart"

function ScrollManager() {
  const { pathname, hash } = useLocation()

  // Before paint, so the incoming page is captured at the top for the transition.
  useLayoutEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" })
  }, [pathname, hash])

  useEffect(() => {
    if (!hash) return
    const timer = window.setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    }, 350)
    return () => window.clearTimeout(timer)
  }, [pathname, hash])

  return null
}

function Tracker() {
  usePageTracking()
  return null
}

export function Layout() {
  const { pathname } = useLocation()
  const contactPage = useMatch("/contact")
  useViewportHeight()
  useSmoothWheelScroll(pathname)
  useButtonReveal(pathname)

  return (
    <EditModeProvider>
      <CartProvider>
        <div id="top" className="relative bg-paper text-ink">
          {/* Recolours artwork to the ink brown; used by the .ink-tint class. */}
          <svg aria-hidden="true" className="absolute size-0">
            <filter id="ink-tint" colorInterpolationFilters="sRGB">
              <feColorMatrix values="0 0 0 0 0.102  0 0 0 0 0.071  0 0 0 0 0.043  0 0 0 1 0" />
            </filter>
            {/* Roughens a thin line like Emporio's worn, letterpress display type. */}
            <filter id="rough-edge" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.25" numOctaves="3" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="3" />
            </filter>
          </svg>
          <ScrollManager />
          <Tracker />
          <ScrollProgress />
          <Nav solid={Boolean(contactPage)} />
          <main key={pathname} className="page-enter relative z-[1] bg-paper">
            <Outlet />
          </main>
          <Footer />
          <CartButton />
          <CartDrawer />
          <MarketingPopup />
          <ConsentBanner />
          <EditToolbar />
        </div>
      </CartProvider>
    </EditModeProvider>
  )
}

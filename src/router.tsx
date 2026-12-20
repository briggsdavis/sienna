import { lazy, Suspense, type ComponentType } from "react"
import { createBrowserRouter, Navigate } from "react-router"
import { Layout } from "@/components/layout/layout"
import { Catering } from "@/pages/catering"
import { CateringCheckout } from "@/pages/checkout"
import { Contact } from "@/pages/contact"
import { Emporio } from "@/pages/emporio"
import { EventDetails } from "@/pages/event-details"
import { Events } from "@/pages/events"
import { Home } from "@/pages/home"
import { MenuPage } from "@/pages/menu"
import { Mezzo } from "@/pages/mezzo"
import { NotFound } from "@/pages/not-found"
import { Order } from "@/pages/order"
import { Privacy } from "@/pages/privacy"
import { Tetto } from "@/pages/tetto"

const named = <T extends string>(load: () => Promise<Record<T, ComponentType>>, name: T) =>
  lazy(async () => ({ default: (await load())[name] }))

const AdminLayout = named(() => import("@/admin/layout"), "AdminLayout")
const Overview = named(() => import("@/admin/overview"), "Overview")
const InquiriesAdmin = named(() => import("@/admin/inquiries"), "InquiriesAdmin")
const MenusAdmin = named(() => import("@/admin/menus"), "MenusAdmin")
const FeaturedAdmin = named(() => import("@/admin/featured"), "FeaturedAdmin")
const EventsAdmin = named(() => import("@/admin/events"), "EventsAdmin")
const AnnouncementsAdmin = named(() => import("@/admin/marketing"), "AnnouncementsAdmin")
const PopupsAdmin = named(() => import("@/admin/marketing"), "PopupsAdmin")
const SubscribersAdmin = named(() => import("@/admin/subscribers"), "SubscribersAdmin")
const SettingsAdmin = named(() => import("@/admin/settings"), "SettingsAdmin")
const AccessAdmin = named(() => import("@/admin/access"), "AccessAdmin")

export const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <NotFound />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/emporio", element: <Emporio /> },
      { path: "/mezzo", element: <Mezzo /> },
      { path: "/tetto", element: <Tetto /> },
      { path: "/menus", element: <Navigate to="/menus/mezzo" replace /> },
      { path: "/menus/:restaurant", element: <MenuPage /> },
      { path: "/events", element: <Events /> },
      { path: "/events/:eventId/:occurrence", element: <EventDetails /> },
      { path: "/catering", element: <Catering /> },
      { path: "/catering/checkout", element: <CateringCheckout /> },
      { path: "/contact", element: <Contact /> },
      { path: "/privacy", element: <Privacy /> },
      { path: "/order", element: <Order /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  {
    path: "/admin",
    element: (
      <Suspense fallback={null}>
        <AdminLayout />
      </Suspense>
    ),
    errorElement: <NotFound />,
    children: [
      { index: true, element: <Overview /> },
      {
        path: "inquiries",
        element: <Navigate to="/admin/inquiries/catering" replace />,
      },
      { path: "inquiries/:kind", element: <InquiriesAdmin /> },
      { path: "menus", element: <Navigate to="/admin/menus/tetto" replace /> },
      { path: "menus/:menu", element: <MenusAdmin /> },
      { path: "featured", element: <FeaturedAdmin /> },
      { path: "specials", element: <Navigate to="/admin/featured" replace /> },
      { path: "events", element: <EventsAdmin /> },
      { path: "marketing", element: <Navigate to="/admin/announcements" replace /> },
      { path: "announcements", element: <AnnouncementsAdmin /> },
      { path: "popup", element: <PopupsAdmin /> },
      { path: "subscribers", element: <SubscribersAdmin /> },
      { path: "settings", element: <SettingsAdmin /> },
      { path: "access", element: <AccessAdmin /> },
    ],
  },
])

// Every in-app navigation runs as a view transition, so pages blur across (see index.css).
// Moves within the admin skip it: the admin layout fades its own pages (see AdminOutlet).
const navigate = router.navigate.bind(router)
const isAdmin = (path: string | undefined) => path?.startsWith("/admin") ?? false
router.navigate = ((to: Parameters<typeof navigate>[0], opts?: Parameters<typeof navigate>[1]) => {
  if (typeof to === "number") return navigate(to)
  const target = typeof to === "string" ? to : (to?.pathname ?? undefined)
  const withinAdmin = isAdmin(router.state.location.pathname) && isAdmin(target)
  // Links pass viewTransition: undefined explicitly, so default it after the spread.
  return navigate(to, {
    ...opts,
    viewTransition: opts?.viewTransition ?? !withinAdmin,
  })
}) as typeof router.navigate

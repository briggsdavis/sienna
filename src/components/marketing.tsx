import { useQuery } from "convex/react"
import { useEffect, useState, type ReactNode } from "react"
import { Link, useLocation } from "react-router"
import { ExternalLink } from "@/components/external-link"
import { SignupForm } from "@/components/signup-form"
import { setConsent, useConsent } from "@/lib/analytics"
import { isInternal, todayKey } from "@/lib/util"
import { api } from "../../convex/_generated/api"

const TONES = {
  sienna: "bg-sienna text-cream",
  ink: "bg-ink text-cream",
  cream: "bg-cream text-ink border-b border-ink/10",
}

export function AnnouncementBar() {
  const announcements = useQuery(api.marketing.activeAnnouncements)
  const [dismissed, setDismissed] = useState<string[]>(() =>
    JSON.parse(sessionStorage.getItem("sm_dismissed") ?? "[]"),
  )
  const today = todayKey()
  const current = announcements?.find(
    (a) =>
      !dismissed.includes(a._id) &&
      (!a.startDate || a.startDate <= today) &&
      (!a.endDate || a.endDate >= today),
  )
  // Keep the last announcement on hand so it can fade and fold away after it's dismissed.
  const [last, setLast] = useState(current)
  if (current && current._id !== last?._id) setLast(current)
  // Open one frame after mounting, so the first appearance animates rather than snaps.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])
  const shown = current ?? last
  if (!shown) return null
  const open = ready && !!current

  const dismiss = () => {
    const next = [...dismissed, shown._id]
    sessionStorage.setItem("sm_dismissed", JSON.stringify(next))
    setDismissed(next)
  }

  const cta =
    shown.ctaText &&
    shown.ctaUrl &&
    (isInternal(shown.ctaUrl) ? (
      <Link to={shown.ctaUrl} className="underline underline-offset-4 hover:opacity-80">
        {shown.ctaText}
      </Link>
    ) : (
      <ExternalLink href={shown.ctaUrl} className="underline underline-offset-4 hover:opacity-80">
        {shown.ctaText}
      </ExternalLink>
    ))

  return (
    // The row grows from zero height while the bar fades in, so the nav below slides
    // down smoothly instead of jumping; dismissing runs the same motion in reverse.
    <div
      className={`relative z-[55] grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        open ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"
      }`}
      role="region"
      aria-label="Announcement"
      aria-hidden={!open || undefined}
    >
      <AnnouncementStrip
        className="min-h-0 overflow-hidden"
        message={shown.message}
        tone={shown.tone}
        cta={cta}
        onDismiss={shown.dismissible ? dismiss : undefined}
      />
    </div>
  )
}

/** The look of the announcement bar, shared with the admin preview. */
export function AnnouncementStrip({
  message,
  tone,
  cta,
  onDismiss,
  className = "",
}: {
  message: string
  tone: keyof typeof TONES
  cta?: ReactNode
  /** Shows the close button; omit for a bar visitors can't close. */
  onDismiss?: () => void
  className?: string
}) {
  return (
    <div className={`relative ${TONES[tone]} ${className}`}>
      {/* Knockout's capitals sit 0.035em above the centre of its line box; the
          uneven padding lowers them so the line reads as vertically centred. */}
      <div className="mx-auto flex max-w-[1600px] items-center justify-center gap-4 px-10 pt-[calc(0.55rem+0.035em)] pb-[calc(0.55rem-0.035em)] text-center font-knockout text-[1.05rem] leading-none tracking-[0.06em] uppercase">
        <span>{message}</span>
        {cta && <span className="tracking-[0.12em]">{cta}</span>}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss announcement"
            className="absolute top-1/2 right-3 grid size-7 -translate-y-1/2 place-items-center opacity-70 hover:opacity-100"
          >
            <i className="ph ph-x block text-base leading-none" />
          </button>
        )}
      </div>
    </div>
  )
}

export function MarketingPopup() {
  const popup = useQuery(api.marketing.activePopup)
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!popup || pathname.startsWith("/admin")) return
    if (
      popup.pages.length > 0 &&
      !popup.pages.some(
        (p) => p === pathname || (p.endsWith("*") && pathname.startsWith(p.slice(0, -1))),
      )
    )
      return
    const key = `sm_popup_${popup._id}`
    const last = Number(localStorage.getItem(key) ?? 0)
    const wait = popup.frequencyDays * 24 * 60 * 60 * 1000
    if (last && (popup.frequencyDays === 0 || Date.now() - last < wait)) return
    const timer = window.setTimeout(() => {
      setOpen(true)
      localStorage.setItem(key, String(Date.now()))
    }, popup.delaySeconds * 1000)
    return () => window.clearTimeout(timer)
  }, [popup, pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  if (!open || !popup) return null

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-ink/60 p-4"
      onClick={() => setOpen(false)}
    >
      <PopupPanel popup={popup} onClose={() => setOpen(false)} />
    </div>
  )
}

export function ConsentBanner() {
  const consent = useConsent()
  const { pathname } = useLocation()
  if (consent || pathname.startsWith("/admin")) return null
  return (
    <div className="fixed inset-x-4 bottom-4 z-[140] mx-auto max-w-2xl rounded-2xl bg-ink/95 p-5 text-cream shadow-2xl backdrop-blur sm:flex sm:items-center sm:gap-6">
      <p className="font-body text-sm leading-relaxed text-cream/85">
        We use a first-party, anonymous visit counter to see which pages help guests. No ad
        trackers.{" "}
        <Link to="/privacy" className="underline">
          Privacy policy
        </Link>
      </p>
      <div className="mt-4 flex shrink-0 gap-2 sm:mt-0">
        <button
          type="button"
          onClick={() => setConsent("denied")}
          className="rounded-full border border-cream/30 px-4 py-2 font-serif text-2xs tracking-[0.2em] uppercase hover:bg-cream/10"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => setConsent("granted")}
          className="rounded-full bg-cream px-4 py-2 font-serif text-2xs tracking-[0.2em] text-ink uppercase hover:bg-paper"
        >
          Accept
        </button>
      </div>
    </div>
  )
}

type PopupContent = {
  headline: string
  body: string
  image: string | null
  askName: boolean
  buttonLabel: string
  successMessage: string
}

/** The popup card itself, shared with the admin preview (where the form is inert). */
export function PopupPanel({
  popup,
  onClose,
  preview = false,
}: {
  popup: PopupContent
  onClose: () => void
  preview?: boolean
}) {
  return (
    <div
      role={preview ? undefined : "dialog"}
      aria-modal={preview ? undefined : true}
      aria-labelledby={preview ? undefined : "popup-title"}
      onClick={(e) => e.stopPropagation()}
      className={`relative grid w-full max-w-3xl overflow-hidden bg-sienna text-cream shadow-2xl ${popup.image ? "md:grid-cols-2" : ""}`}
    >
      {popup.image && (
        <img src={popup.image} alt="" className="hidden h-full w-full object-cover md:block" />
      )}
      <div className="p-8 md:p-10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 text-cream/80 hover:text-cream"
        >
          <i className="ph ph-x text-2xl" />
        </button>
        <h2
          id={preview ? undefined : "popup-title"}
          className="font-display text-5xl leading-[0.9]"
        >
          {popup.headline}
        </h2>
        <p className="mt-4 font-body text-lg leading-relaxed text-cream/85">{popup.body}</p>
        <div inert={preview || undefined}>
          <SignupForm
            source="popup"
            tone="sienna"
            askName={popup.askName}
            buttonLabel={popup.buttonLabel}
            successMessage={popup.successMessage}
          />
        </div>
      </div>
    </div>
  )
}

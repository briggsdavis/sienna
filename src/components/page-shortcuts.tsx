import { Link } from "react-router"

export type Shortcut = { label: string; icon: string; href: string }

export function PageShortcuts({
  shortcuts,
  tone = "paper",
}: {
  shortcuts: readonly Shortcut[]
  /** sienna: cream buttons on the red intro; mezzo: Mezzo's dark red buttons on cream. */
  tone?: "paper" | "sienna" | "mezzo"
}) {
  const sienna = tone === "sienna"
  const className = {
    sienna: "btn-lift bg-paper text-ink hover:bg-ink hover:text-cream",
    // Mezzo's own button: Knockout 71, with the slow two-layer fill on hover.
    mezzo: "btn-lift bg-sienna-deep text-cream",
    paper:
      "btn-lift border border-ink/20 text-ink hover:border-sienna hover:bg-sienna hover:text-cream",
  }[tone]
  return (
    <nav
      className={{ sienna: "relative", mezzo: "bg-cream pt-4", paper: "bg-paper" }[tone]}
      aria-label="Page shortcuts"
    >
      <div
        className={`site-container flex flex-wrap gap-3 py-5 ${sienna || tone === "mezzo" ? "justify-center" : ""}`}
      >
        {shortcuts.map(({ label, icon, href }) => {
          const content = (
            <>
              <i aria-hidden="true" className={`ph ${icon} text-sm`} />
              {label}
            </>
          )
          return href.startsWith("#") ? (
            <a key={label} href={href} className={className}>
              {content}
            </a>
          ) : (
            <Link key={label} to={href} className={className}>
              {content}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

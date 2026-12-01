import { useEffect, useRef, useState } from "react"
import { DrinkDrawing } from "@/components/drink-drawings"
import { EImage, EText, useEditablePageContent, useEditMode } from "@/components/editable"
import { ROOFTOP_DRINKS } from "@/content/tetto"
import { unsplash } from "@/lib/site"

const LAST_DRINK = ROOFTOP_DRINKS.length - 1

/** Scroll distance for the skyline to open up and the card to arrive, in svh. */
const ZOOM_SVH = 110
/** Scroll distance spent turning through the drinks, in svh. */
const DRINKS_SVH = 252
const SKYLINE = unsplash("1619697940685-5c224f34dfbd", 2400, 80)

/*
 * "On the Roof": a Pittsburgh skyline starts as a rounded window at half the size of the
 * screen and opens to fill it as you scroll. Once it fills, a cream card rises
 * over it with the rooftop drinks, which then turn as you keep scrolling.
 */
export function RooftopDrinks() {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [cardShown, setCardShown] = useState(false)
  const copy = useEditablePageContent()
  const { editing } = useEditMode()

  // The drink on show follows the scroll through the track.
  useEffect(() => {
    const region = track.current
    const view = stage.current
    if (!region || !view) return
    let frame = 0
    const update = () => {
      frame = 0
      const travel = Math.max(1, region.offsetHeight - view.offsetHeight)
      const progress = Math.min(1, Math.max(0, -region.getBoundingClientRect().top / travel))
      setActive(Math.round(progress * LAST_DRINK))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const el = section.current
    const view = stage.current
    if (!el || !view) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    const update = () => {
      frame = 0
      const vh = window.innerHeight
      const top = el.getBoundingClientRect().top
      const still = motion.matches || editing
      // Opens from when the window is half on screen until 80% of the zoom distance.
      const travelled = vh * 0.5 - top
      const zoomSpan = vh * 0.5 + (ZOOM_SVH / 100) * vh * 0.8
      const zoom = still ? 1 : Math.min(1, Math.max(0, travelled / zoomSpan))
      const eased = zoom * zoom * (3 - 2 * zoom)
      view.style.setProperty("--roof-zoom", eased.toFixed(4))
      // The card fades in and grows over the last 30% of the zoom.
      const card = Math.min(1, Math.max(0, (zoom - 0.7) / 0.3))
      view.style.setProperty("--roof-card", (card * card * (3 - 2 * card)).toFixed(4))
      // Its corners straighten over a longer stretch: from when it appears until
      // 60% of a screen after the skyline has fully opened.
      const roundStart = zoomSpan * 0.7
      const round = still
        ? 1
        : Math.min(1, Math.max(0, (travelled - roundStart) / (zoomSpan - roundStart + vh * 0.6)))
      view.style.setProperty("--roof-round", round.toFixed(4))
      setCardShown(card > 0.5)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    motion.addEventListener("change", schedule)
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      motion.removeEventListener("change", schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [editing])

  const choose = (index: number) => {
    if (!track.current || !stage.current) return
    const top = window.scrollY + track.current.getBoundingClientRect().top
    const distance = track.current.offsetHeight - stage.current.offsetHeight
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({
      top: top + (distance * index) / LAST_DRINK,
      behavior: editing || reduced ? "instant" : "smooth",
    })
  }

  return (
    <section
      ref={section}
      id="on-the-roof"
      aria-labelledby="tetto-drinks-title"
      className="relative bg-paper text-ink"
      style={{ height: `${100 + ZOOM_SVH + DRINKS_SVH}svh` }}
    >
      {/* The drinks turn while this track scrolls past, after the skyline has opened. */}
      <div
        ref={track}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0"
        style={{ top: `${ZOOM_SVH}svh` }}
      />
      <div ref={stage} className="roof-stage sticky top-0 h-svh overflow-hidden">
        <div className="roof-window absolute inset-0 overflow-hidden bg-ink">
          <EImage k="drinks.skyline" d={SKYLINE}>
            {(src) => (
              <img
                src={src}
                alt="The Pittsburgh skyline"
                loading="lazy"
                className="roof-skyline h-full w-full object-cover"
              />
            )}
          </EImage>
          <div className="roof-shade absolute inset-0 bg-ink/35" />
        </div>

        <div
          className="roof-card-wrap absolute inset-0 grid place-items-center px-3 py-4 sm:px-6 md:py-8"
          inert={!cardShown}
        >
          <div className="roof-card w-full max-w-6xl bg-cream px-5 py-6 text-ink shadow-[0_30px_80px_rgba(26,18,11,0.35)] sm:px-8 md:px-12 md:py-10">
            <h2
              id="tetto-drinks-title"
              className="text-center font-display text-[clamp(2.4rem,min(6.4vw,9svh),5.5rem)] leading-[0.95] tracking-tight"
            >
              <EText k="drinks.title" d="On the Roof" />
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-center font-body text-base leading-relaxed text-ink-soft md:mt-3 md:text-lg">
              <EText
                k="drinks.body"
                d="Thirty rotating drafts, wine by the glass, cocktails, spritzes and something sparkling, all poured under the open sky."
              />
            </p>
            <div className="mt-3 grid items-center gap-3 md:mt-6 md:grid-cols-[1fr_0.95fr] md:gap-12">
              {/* Line drawings in the style of the building drawing, cross-fading per drink. */}
              <div aria-hidden="true" className="roof-drink-visual relative text-crimson">
                {ROOFTOP_DRINKS.map((drink, index) => (
                  <DrinkDrawing
                    key={drink.shape}
                    shape={drink.shape}
                    className="drink-drawing-swap absolute inset-0 m-auto h-full w-full"
                    active={index === active}
                  />
                ))}
              </div>
              <div>
                <div className="tetto-drink-notes">
                  {ROOFTOP_DRINKS.map((drink, index) => (
                    <article
                      key={drink.shape}
                      className="tetto-drink-note"
                      data-active={index === active}
                      inert={index !== active}
                    >
                      <h3 className="font-display leading-none">
                        <EText k={`drinks.${drink.shape}.name`} d={drink.name} />
                      </h3>
                      <p className="mt-3 font-body text-lg text-ink-soft">
                        <EText k={`drinks.${drink.shape}.note`} d={drink.note} />
                      </p>
                    </article>
                  ))}
                </div>
                <nav
                  aria-label="Choose a rooftop drink"
                  className="tetto-drink-picker mt-4 flex flex-wrap gap-1.5"
                >
                  {ROOFTOP_DRINKS.map((drink, index) => (
                    <button
                      type="button"
                      key={drink.shape}
                      aria-label={`Show ${copy?.[`drinks.${drink.shape}.name`]?.text ?? drink.name}`}
                      aria-current={index === active ? "true" : undefined}
                      onClick={() => choose(index)}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </button>
                  ))}
                </nav>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

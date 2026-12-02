import { useEffect, useRef, useState } from "react"
import { EImage, EText, useEditablePageContent, useEditMode } from "@/components/editable"
import { SAUCES } from "@/content/emporio"
import { useScrollCorners } from "@/hooks/use-scroll-corners"
import { unsplash } from "@/lib/site"

const HEAT_LEVELS = ["No heat", "Mild", "Medium", "Hot"]

/** The five sauces shown in Step 4, with a stand-in photo each (replaceable on the page). */
const PICKS = [
  { sauce: SAUCES[0], image: "/images/mezzo/meatballs-al-forno.webp" },
  { sauce: SAUCES[2], image: "/images/mezzo/gemelli-vodka.webp" },
  { sauce: SAUCES[4], image: unsplash("1620167790054-de54f34308bb", 1200, 80) },
  { sauce: SAUCES[5], image: unsplash("1529042410759-befb1204b468", 1200, 80) },
  { sauce: SAUCES[6], image: unsplash("1520218508822-998633d997e6", 1200, 80) },
] as const

const COUNT = PICKS.length
const wrapIndex = (index: number) => ((index % COUNT) + COUNT) % COUNT

/*
 * Emporio Step 4, "Choose a sauce": the sauces sit on a horizontal scroll strip that
 * snaps to each photo. Scroll, swipe, or use the arrows and numbers; the name and notes
 * swap with whichever sauce is centred. Photos round off and square up on page scroll.
 */
export function SauceCarousel() {
  const stripRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const [active, setActive] = useState(0)
  const content = useEditablePageContent()
  const { editing } = useEditMode()
  const region = useScrollCorners<HTMLElement>(PICKS)
  const images = PICKS.map(
    (pick, index) => content?.[`sauceCarousel.${index}.image`]?.image ?? pick.image,
  )

  // Whichever card is nearest the strip's centre is the active sauce.
  useEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    let frame = 0
    const update = () => {
      frame = 0
      const centre = strip.scrollLeft + strip.clientWidth / 2
      let best = 0
      let bestDistance = Infinity
      cardRefs.current.forEach((el, index) => {
        if (!el) return
        const distance = Math.abs(el.offsetLeft + el.offsetWidth / 2 - centre)
        if (distance < bestDistance) {
          bestDistance = distance
          best = index
        }
      })
      setActive(best)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    strip.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      strip.removeEventListener("scroll", onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const goTo = (index: number) => {
    const strip = stripRef.current
    const el = cardRefs.current[index]
    if (!strip || !el) return
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    strip.scrollTo({
      left: el.offsetLeft + el.offsetWidth / 2 - strip.clientWidth / 2,
      behavior: smooth ? "smooth" : "auto",
    })
  }

  const step = (direction: 1 | -1) => goTo(wrapIndex(active + direction))

  const { sauce } = PICKS[active]

  return (
    <section
      ref={region}
      id="sauces"
      aria-labelledby="emporio-sauce-carousel-title"
      className="scroll-mt-16 overflow-hidden bg-cream py-16 text-ink md:py-24"
    >
      <div className="site-container text-center">
        <h2 id="emporio-sauce-carousel-title" className="leading-none">
          <span className="block font-display text-[clamp(1.5rem,2.6vw,2.25rem)] tracking-wide uppercase">
            <EText k="sauceCarousel.step" d="Step 4" />
          </span>
          <span className="mt-2 block font-ultra text-[clamp(2.4rem,calc(6vw*var(--site-type-scale)),5rem)] leading-[1.02] uppercase">
            <EText k="sauceCarousel.title" d="Choose a sauce" />
          </span>
        </h2>
        <p className="mt-3 font-body text-lg text-ink-soft">
          <EText k="sauceCarousel.body" d="Made in-house, ladled over whatever you build." />
        </p>
      </div>

      <div
        ref={stripRef}
        className="sauce-strip mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-[calc(50%-var(--sauce-w)/2)] pb-2 [--sauce-w:min(78vw,55vh)] md:[--sauce-w:min(50vw,55vh)] md:mt-10 md:gap-8"
      >
        {PICKS.map((pick, index) => (
          <div
            key={pick.sauce.name}
            ref={(el) => {
              cardRefs.current[index] = el
            }}
            className="w-(--sauce-w) shrink-0 snap-center"
          >
            <div
              data-scroll-corners
              className="photo-frame relative aspect-[4/3] overflow-hidden bg-ink/25"
            >
              <img
                src={images[index]}
                alt={pick.sauce.name}
                draggable={false}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="site-container mt-6 flex flex-col items-center text-center md:mt-8">
        <div aria-live="polite" className="min-h-[7.5rem]">
          <h3
            key={sauce.name}
            className="sauce-carousel-name font-display text-[clamp(2rem,4.5vw,3.75rem)] leading-none text-sienna"
          >
            <EText k={`sauceCarousel.${active}.name`} d={sauce.name} />
          </h3>
          <p className="mt-2 font-body text-lg text-ink-soft">
            <EText k={`sauceCarousel.${active}.note`} d={sauce.note} />
          </p>
          <p className="mt-2 inline-flex items-center gap-2 font-sans text-sm text-ink-soft">
            <span className="inline-flex gap-0.5" aria-hidden="true">
              {[1, 2, 3].map((level) => (
                <i
                  key={level}
                  className={`${level <= sauce.heat ? "ph-fill text-sienna" : "ph text-ink/25"} ph-flame`}
                />
              ))}
            </span>
            {HEAT_LEVELS[sauce.heat]}
          </p>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous sauce"
            className="grid size-11 place-items-center rounded-full border border-ink/25 text-ink transition-colors hover:border-sienna hover:bg-sienna hover:text-cream"
          >
            <i aria-hidden="true" className="ph ph-arrow-left" />
          </button>
          <nav aria-label="Choose a sauce" className="emporio-sauce-picker flex gap-1.5 font-sans">
            {PICKS.map((pick, index) => (
              <button
                type="button"
                key={pick.sauce.name}
                aria-label={`Show ${pick.sauce.name}`}
                aria-current={index === active ? "true" : undefined}
                onClick={() => goTo(index)}
              >
                {String(index + 1).padStart(2, "0")}
              </button>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next sauce"
            className="grid size-11 place-items-center rounded-full border border-ink/25 text-ink transition-colors hover:border-sienna hover:bg-sienna hover:text-cream"
          >
            <i aria-hidden="true" className="ph ph-arrow-right" />
          </button>
        </div>

        {/* While editing, each sauce photo can be replaced here. */}
        {editing && (
          <div className="mt-8 grid w-full max-w-3xl grid-cols-5 gap-3">
            {PICKS.map((pick, index) => (
              <div key={pick.sauce.name} className="relative aspect-[4/3] overflow-hidden">
                <EImage k={`sauceCarousel.${index}.image`} d={pick.image}>
                  {(src) => (
                    <img src={src} alt={pick.sauce.name} className="h-full w-full object-cover" />
                  )}
                </EImage>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

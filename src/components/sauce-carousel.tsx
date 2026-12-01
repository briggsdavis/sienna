import { useEffect, useRef, useState, type PointerEvent } from "react"
import { EImage, EText, useEditablePageContent, useEditMode } from "@/components/editable"
import { SAUCES } from "@/content/emporio"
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

// Curved carousel geometry, as on Mezzo's daily specials: cards sit on the outside of a
// turning drum, cut into thin slices so each image bends with the curve.
const CARD_GAP = 0.04
const RADIUS = 2.25
const PERSPECTIVE = 4
const CARD_ASPECT = 0.75
const SLICES = 20
const CARD_ANGLE = (1 + CARD_GAP) / RADIUS
const COUNT = PICKS.length

function wrapOffset(offset: number) {
  const d = ((offset % COUNT) + COUNT) % COUNT
  return d > COUNT / 2 ? d - COUNT : d
}
const wrapIndex = (index: number) => ((index % COUNT) + COUNT) % COUNT

/*
 * Emporio Step 4, "Choose a sauce": the sauces turn by on a curved carousel, stepped
 * with the arrows, the numbers or a swipe. The name and notes swap with each sauce.
 */
export function SauceCarousel() {
  const stageRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const positionRef = useRef(0)
  const [active, setActive] = useState(0)
  const content = useEditablePageContent()
  const { editing } = useEditMode()
  const images = PICKS.map(
    (pick, index) => content?.[`sauceCarousel.${index}.image`]?.image ?? pick.image,
  )

  const layout = (position: number) => {
    positionRef.current = position
    const stage = stageRef.current
    const ring = ringRef.current
    if (!stage || !ring) return
    const card = Math.min(stage.clientWidth * 0.5, window.innerHeight * 0.55)
    const fade = Math.max(0, (stage.offsetWidth - card) / 2 - 4)
    stage.style.height = `${card * CARD_ASPECT * 1.06}px`
    stage.style.setProperty("--ring-w", `${card}px`)
    stage.style.setProperty("--ring-r", `${card * RADIUS}px`)
    stage.style.perspective = `${card * PERSPECTIVE}px`
    stage.style.maskImage = `linear-gradient(to right, transparent, #000 ${fade}px, #000 calc(100% - ${fade}px), transparent)`
    ring.style.transform = `translateZ(${-card * RADIUS}px)`
    cardRefs.current.forEach((el, index) => {
      if (!el) return
      const d = wrapOffset(index - position)
      el.style.visibility = Math.abs(d) < 2.2 ? "visible" : "hidden"
      el.style.transform = `rotateY(${d * CARD_ANGLE}rad)`
    })
  }

  // Lay out on mount and resize.
  useEffect(() => {
    const onResize = () => layout(positionRef.current)
    onResize()
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
    // layout only touches refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Turn the drum the short way round to the chosen sauce.
  useEffect(() => {
    const from = positionRef.current
    const to = from + wrapOffset(active - from)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || from === to) {
      layout(to)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 650)
      layout(from + (to - from) * (1 - Math.pow(1 - t, 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  const step = (direction: 1 | -1) => setActive((current) => wrapIndex(current + direction))

  const swipe = useRef<number | null>(null)
  const onPointerDown = (e: PointerEvent) => {
    swipe.current = e.clientX
  }
  const onPointerUp = (e: PointerEvent) => {
    if (swipe.current === null) return
    const dx = e.clientX - swipe.current
    swipe.current = null
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1)
  }

  const { sauce } = PICKS[active]

  return (
    <section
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
        ref={stageRef}
        aria-hidden="true"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
        className="relative mt-8 touch-pan-y select-none [perspective-origin:50%_50%] md:mt-10"
      >
        <div ref={ringRef} className="absolute inset-0 [transform-style:preserve-3d]">
          {PICKS.map((pick, index) => (
            <div
              key={pick.sauce.name}
              ref={(el) => {
                cardRefs.current[index] = el
              }}
              className="absolute inset-0 [transform-style:preserve-3d]"
            >
              {Array.from({ length: SLICES }, (_, slice) => {
                const along = (slice + 0.5) / SLICES - 0.5
                return (
                  <div
                    key={slice}
                    className="absolute top-1/2 left-1/2 overflow-hidden bg-ink/25 [backface-visibility:hidden]"
                    style={{
                      width: `calc(var(--ring-w) / ${SLICES} + 0.6px)`,
                      height: `calc(var(--ring-w) * ${CARD_ASPECT})`,
                      margin: `calc(var(--ring-w) * ${-CARD_ASPECT / 2}) 0 0 calc(var(--ring-w) / ${-2 * SLICES})`,
                      transform: `rotateY(${along / RADIUS}rad) translateZ(var(--ring-r))`,
                    }}
                  >
                    <img
                      src={images[index]}
                      alt=""
                      draggable={false}
                      className="h-full max-w-none object-cover"
                      style={{
                        width: "var(--ring-w)",
                        marginLeft: `calc(var(--ring-w) * ${-slice / SLICES})`,
                      }}
                    />
                  </div>
                )
              })}
            </div>
          ))}
        </div>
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
                onClick={() => setActive(index)}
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

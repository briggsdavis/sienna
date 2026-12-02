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
const SLICES = 12
const CARD_ANGLE = (1 + CARD_GAP) / RADIUS
const COUNT = PICKS.length

/**
 * The rough red frame as an SVG image: same roughening as the site's #rough-edge filter,
 * but rasterised once by the browser and reused by every slice of every card.
 */
function frameImage(width: number, height: number, radius: number) {
  const w = Math.round(width)
  const h = Math.round(height)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><filter id="r" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.25" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter><rect x="1.75" y="1.75" width="${w - 3.5}" height="${h - 3.5}" rx="${Math.max(0, radius - 1.75)}" fill="none" stroke="#faf4e6" stroke-width="2.5" filter="url(#r)"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

function wrapOffset(offset: number) {
  const d = ((offset % COUNT) + COUNT) % COUNT
  return d > COUNT / 2 ? d - COUNT : d
}
const wrapIndex = (index: number) => ((index % COUNT) + COUNT) % COUNT

/*
 * Emporio Step 4, "Choose a sauce": the sauces turn by on a curved carousel, stepped
 * with the arrows, the numbers, a sideways scroll or a drag, and turn round forever. The
 * name and notes swap with each sauce.
 *
 * Performance: each frame only rewrites the cards' rotations. Geometry is measured on
 * resize; the rounded corners and rough frame come from one cached SVG image per corner
 * radius (stepped, so it only changes a few times as the page scrolls), instead of a live
 * SVG filter on every slice.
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

  const cardWidthRef = useRef(400)
  const shownRef = useRef<boolean[]>([])

  // Sizes the drum; only on mount and resize.
  const measure = () => {
    const stage = stageRef.current
    const ring = ringRef.current
    if (!stage || !ring) return
    const card = Math.min(stage.clientWidth * 0.5, window.innerHeight * 0.55)
    cardWidthRef.current = card
    const fade = Math.max(0, (stage.offsetWidth - card) / 2 - 4)
    stage.style.height = `${card * CARD_ASPECT * 1.06}px`
    stage.style.setProperty("--ring-w", `${card}px`)
    stage.style.setProperty("--ring-r", `${card * RADIUS}px`)
    stage.style.perspective = `${card * PERSPECTIVE}px`
    stage.style.maskImage = `linear-gradient(to right, transparent, #000 ${fade}px, #000 calc(100% - ${fade}px), transparent)`
    ring.style.transform = `translateZ(${-card * RADIUS}px)`
  }

  // Turns the drum; the only work done per animation frame.
  const layout = (position: number) => {
    positionRef.current = position
    cardRefs.current.forEach((el, index) => {
      if (!el) return
      const d = wrapOffset(index - position)
      const shown = Math.abs(d) < 2.2
      if (shownRef.current[index] !== shown) {
        shownRef.current[index] = shown
        el.style.visibility = shown ? "visible" : "hidden"
      }
      if (shown) el.style.transform = `rotateY(${d * CARD_ANGLE}rad)`
    })
  }

  // Lay out on mount and resize.
  useEffect(() => {
    const onResize = () => {
      measure()
      layout(positionRef.current)
      updateCorners(true)
    }
    onResize()
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
    // measure and layout only touch refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Corners round off below the middle of the screen and square up as the drum reaches
  // it, like the page's other photos. The radius is stepped so the frame image is redrawn
  // only a handful of times.
  const radiusRef = useRef(-1)
  const updateCorners = (force = false) => {
    const stage = stageRef.current
    if (!stage) return
    const card = cardWidthRef.current
    const height = card * CARD_ASPECT
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const { top, height: stageHeight } = stage.getBoundingClientRect()
    const middle = window.innerHeight / 2
    const progress = reduce
      ? 0
      : Math.max(0, Math.min(1, (top + stageHeight / 2 - middle) / middle))
    const radius = Math.round(((height / 2) * progress) / 6) * 6
    if (!force && radius === radiusRef.current) return
    radiusRef.current = radius
    stage.style.setProperty("--sauce-radius", `${radius}px`)
    stage.style.setProperty("--sauce-frame", frameImage(card, height, radius))
  }
  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        updateCorners()
      })
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(frame)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The drum eases toward a target position, which wheel, drag and buttons move.
  // Positions are unbounded, so the drum turns forever in either direction.
  const targetRef = useRef(0)
  const frameRef = useRef(0)
  const activeRef = useRef(0)
  const animate = () => {
    if (frameRef.current) return
    const tick = () => {
      const from = positionRef.current
      const to = targetRef.current
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const next = reduce || Math.abs(to - from) < 0.0005 ? to : from + (to - from) * 0.14
      layout(next)
      const index = wrapIndex(Math.round(next))
      if (index !== activeRef.current) {
        activeRef.current = index
        setActive(index)
      }
      frameRef.current = next === to ? 0 : requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)
  }
  useEffect(() => () => cancelAnimationFrame(frameRef.current), [])

  const cardWidth = () => cardWidthRef.current
  const moveTo = (target: number) => {
    targetRef.current = target
    animate()
  }
  const step = (direction: 1 | -1) => moveTo(Math.round(targetRef.current) + direction)
  const goTo = (index: number) =>
    moveTo(Math.round(targetRef.current) + wrapOffset(index - targetRef.current))

  // Sideways wheel / trackpad turns the drum, then it settles on the nearest sauce.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let settle = 0
    const onWheel = (e: WheelEvent) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0
      if (!dx) return
      e.preventDefault()
      moveTo(targetRef.current + dx / cardWidth())
      clearTimeout(settle)
      settle = window.setTimeout(() => moveTo(Math.round(targetRef.current)), 140)
    }
    stage.addEventListener("wheel", onWheel, { passive: false })
    return () => {
      stage.removeEventListener("wheel", onWheel)
      clearTimeout(settle)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Dragging follows the pointer, and a flick carries on before it settles.
  const drag = useRef<{
    x: number
    start: number
    lastX: number
    lastT: number
    v: number
  } | null>(null)
  const onPointerDown = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      x: e.clientX,
      start: targetRef.current,
      lastX: e.clientX,
      lastT: e.timeStamp,
      v: 0,
    }
  }
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dt = Math.max(1, e.timeStamp - d.lastT)
    d.v = (e.clientX - d.lastX) / dt
    d.lastX = e.clientX
    d.lastT = e.timeStamp
    moveTo(d.start - (e.clientX - d.x) / cardWidth())
  }
  const onPointerUp = () => {
    const d = drag.current
    if (!d) return
    drag.current = null
    moveTo(Math.round(targetRef.current - (d.v * 180) / cardWidth()))
  }

  const { sauce } = PICKS[active]

  return (
    <section
      id="sauces"
      aria-labelledby="emporio-sauce-carousel-title"
      className="sauce-carousel-dark scroll-mt-16 overflow-hidden bg-sienna-deep py-16 text-cream md:py-24"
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
        <p className="mt-3 font-body text-lg text-cream/75">
          <EText k="sauceCarousel.body" d="Made in-house, ladled over whatever you build." />
        </p>
      </div>

      <div
        ref={stageRef}
        aria-hidden="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative mt-8 cursor-grab touch-pan-y select-none active:cursor-grabbing [perspective-origin:50%_50%] md:mt-10"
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
                    className="absolute top-1/2 left-1/2 overflow-hidden [backface-visibility:hidden]"
                    style={{
                      width: `calc(var(--ring-w) / ${SLICES} + 0.6px)`,
                      height: `calc(var(--ring-w) * ${CARD_ASPECT})`,
                      margin: `calc(var(--ring-w) * ${-CARD_ASPECT / 2}) 0 0 calc(var(--ring-w) / ${-2 * SLICES})`,
                      transform: `rotateY(${along / RADIUS}rad) translateZ(var(--ring-r))`,
                    }}
                  >
                    {/* The whole card, rounded and framed, shifted so this slice shows its part. */}
                    <div
                      className="relative h-full overflow-hidden bg-ink/40"
                      style={{
                        width: "var(--ring-w)",
                        marginLeft: `calc(var(--ring-w) * ${-slice / SLICES})`,
                        borderRadius: "var(--sauce-radius, 0px)",
                      }}
                    >
                      <img
                        src={images[index]}
                        alt=""
                        draggable={false}
                        decoding="async"
                        className="h-full w-full max-w-none object-cover"
                      />
                      <div
                        className="absolute inset-0 bg-size-[100%_100%]"
                        style={{ backgroundImage: "var(--sauce-frame)" }}
                      />
                    </div>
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
            className="sauce-carousel-name font-display text-[clamp(2rem,4.5vw,3.75rem)] leading-none text-cream"
          >
            <EText k={`sauceCarousel.${active}.name`} d={sauce.name} />
          </h3>
          <p className="mt-2 font-body text-lg text-cream/75">
            <EText k={`sauceCarousel.${active}.note`} d={sauce.note} />
          </p>
          <p className="mt-2 inline-flex items-center gap-2 font-sans text-sm text-cream/75">
            <span className="inline-flex gap-0.5" aria-hidden="true">
              {[1, 2, 3].map((level) => (
                <i
                  key={level}
                  className={`${level <= sauce.heat ? "ph-fill text-cream" : "ph text-cream/25"} ph-flame`}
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
            className="grid size-11 place-items-center rounded-full border border-cream/30 text-cream transition-colors hover:border-cream hover:bg-cream hover:text-sienna-deep"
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
            className="grid size-11 place-items-center rounded-full border border-cream/30 text-cream transition-colors hover:border-cream hover:bg-cream hover:text-sienna-deep"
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

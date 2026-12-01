import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { EText, useEditablePageContent, useEditMode } from "@/components/editable"
import { FadeIn } from "@/components/fade-in"
import { MEATBALL_FLAVORS } from "@/content/emporio"
import { useScrollCorners } from "@/hooks/use-scroll-corners"
import type { createMeatballScene } from "@/lib/meatball-model"

const HEAT_LEVELS = ["No heat", "Mild", "Medium", "Hot"]
const LAST_MEATBALL = MEATBALL_FLAVORS.length - 1

function easePointer(current: number, target: number) {
  return Math.abs(target - current) < 0.003 ? target : current + (target - current) * 0.16
}

/*
 * Emporio Step 3, "Choose your meatball": a 3D meatball that turns as you scroll and
 * changes from one of the five house meatballs to the next. (This was the sauce bottle
 * section; the sauces now have their own carousel in Step 4.)
 */
export function EmporioMeatballs() {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const display = useRef<HTMLDivElement>(null)
  // The red card rounds and grows from 80% as the section scrolls in.
  useScrollCorners(undefined, section)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(0)
  const [modelReady, setModelReady] = useState(false)
  const { editing } = useEditMode()
  const content = useEditablePageContent()
  const names = useMemo(
    () =>
      MEATBALL_FLAVORS.map(
        (flavor, index) => content?.[`meatballs.${index}.name`]?.text ?? flavor.name,
      ),
    [content],
  )
  const flavor = MEATBALL_FLAVORS[active]

  useEffect(() => {
    const region = section.current
    const frame = stage.current
    const visual = display.current
    const surface = canvas.current
    if (!region || !frame || !visual || !surface) return

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let disposed = false
    let renderFrame = 0
    let activeIndex = -1
    let model: ReturnType<typeof createMeatballScene>
    let contextLost = false
    let lastPosition: number | undefined
    let lastSpinning: boolean | undefined
    let pointerX = 0
    let pointerY = 0
    let targetX = 0
    let targetY = 0

    const draw = () => {
      renderFrame = 0
      const distance = Math.max(1, region.offsetHeight - frame.offsetHeight)
      const position =
        LAST_MEATBALL * Math.min(1, Math.max(0, -region.getBoundingClientRect().top / distance))
      const selected = Math.round(position)
      const spinning = !motion.matches && !editing
      const bottlePosition = spinning ? position : selected
      if (selected !== activeIndex) {
        activeIndex = selected
        setActive(selected)
      }

      const nextX = spinning ? easePointer(pointerX, targetX) : 0
      const nextY = spinning ? easePointer(pointerY, targetY) : 0
      const tiltChanged = nextX !== pointerX || nextY !== pointerY
      pointerX = nextX
      pointerY = nextY
      if (spinning && (pointerX !== targetX || pointerY !== targetY)) schedule()

      if (bottlePosition === lastPosition && spinning === lastSpinning && !tiltChanged) return
      lastPosition = bottlePosition
      lastSpinning = spinning
      visual.style.setProperty(
        "--sauce-turn",
        spinning ? `${(position - selected) * 360 - 7.5}deg` : "-7.5deg",
      )
      visual.style.setProperty("--sauce-pointer-x", String(pointerX))
      visual.style.setProperty("--sauce-pointer-y", String(pointerY))
      if (!contextLost) model?.draw(bottlePosition, spinning, pointerX, pointerY)
    }

    const schedule = () => {
      if (!renderFrame) renderFrame = requestAnimationFrame(draw)
    }

    const movePointer = (event: PointerEvent) => {
      if (event.pointerType === "touch" || motion.matches || editing) return
      const bounds = frame.getBoundingClientRect()
      const bottle = visual.getBoundingClientRect()
      const centerX = bottle.left + bottle.width / 2
      const centerY = bottle.top + bottle.height / 2
      const x = event.clientX - centerX
      const y = event.clientY - centerY
      const reachX = x < 0 ? centerX - bounds.left : bounds.right - centerX
      const reachY = y < 0 ? centerY - bounds.top : bounds.bottom - centerY
      targetX = Math.min(1, Math.max(-1, x / reachX))
      targetY = Math.min(1, Math.max(-1, y / reachY))
      schedule()
    }

    const resetPointer = () => {
      targetX = 0
      targetY = 0
      schedule()
    }

    const resize = () => {
      const { clientWidth, clientHeight } = visual
      if (clientWidth && clientHeight) model?.resize(clientWidth, clientHeight)
      lastPosition = undefined
      schedule()
    }

    const initialize = async () => {
      try {
        const { createMeatballScene } = await import("@/lib/meatball-model")
        if (disposed) return
        model = createMeatballScene(surface)
        if (!model) return
        resize()
        setModelReady(true)
      } catch {
        setModelReady(false)
      }
    }

    const visibility = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        visibility.disconnect()
        void initialize()
      },
      { rootMargin: "320px" },
    )
    const size = new ResizeObserver(resize)
    const onContextLost = () => {
      contextLost = true
      setModelReady(false)
    }
    const onContextRestored = () => {
      contextLost = false
      lastPosition = undefined
      schedule()
      setModelReady(true)
    }

    setModelReady(false)
    visibility.observe(visual)
    size.observe(visual)
    window.addEventListener("scroll", schedule, { passive: true })
    motion.addEventListener("change", resetPointer)
    frame.addEventListener("pointermove", movePointer, { passive: true })
    frame.addEventListener("pointerleave", resetPointer)
    surface.addEventListener("webglcontextlost", onContextLost)
    surface.addEventListener("webglcontextrestored", onContextRestored)
    draw()

    return () => {
      disposed = true
      visibility.disconnect()
      size.disconnect()
      window.removeEventListener("scroll", schedule)
      motion.removeEventListener("change", resetPointer)
      frame.removeEventListener("pointermove", movePointer)
      frame.removeEventListener("pointerleave", resetPointer)
      surface.removeEventListener("webglcontextlost", onContextLost)
      surface.removeEventListener("webglcontextrestored", onContextRestored)
      if (renderFrame) cancelAnimationFrame(renderFrame)
      model?.dispose()
    }
  }, [names, editing])

  const chooseSauce = (index: number) => {
    if (!section.current || !stage.current) return
    const top = window.scrollY + section.current.getBoundingClientRect().top
    const distance = section.current.offsetHeight - stage.current.offsetHeight
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({
      top: top + (distance * index) / LAST_MEATBALL,
      behavior: reduceMotion || editing ? "instant" : "smooth",
    })
  }

  return (
    <section
      ref={section}
      id="meatballs"
      aria-labelledby="emporio-meatballs-title"
      className="emporio-sauces scroll-mt-16 bg-cream text-ink"
      style={{ "--sauce-steps": LAST_MEATBALL } as CSSProperties}
    >
      <div ref={stage} className="emporio-sauces-stage">
        <div className="site-container">
          <div
            data-scroll-corners
            data-scroll-corners-max="48"
            className="emporio-sauces-card scroll-grow overflow-hidden bg-linear-to-b from-sienna to-sienna-deep text-cream"
          >
            <div data-emporio-parallax>
              <FadeIn stagger>
                <h2 id="emporio-meatballs-title" className="text-center leading-none">
                  <span className="block font-display text-[clamp(1.5rem,2.6vw,2.25rem)] tracking-wide uppercase">
                    <EText k="meatballs.step" d="Step 3" />
                  </span>
                  <span className="mt-2 block font-ultra text-[clamp(2.2rem,min(6vw,10svh),5rem)] leading-[1.02] uppercase">
                    <EText k="meatballs.stepTitle" d="Choose your meatball" />
                  </span>
                </h2>
                <p className="mt-3 text-center font-body text-lg text-cream/80">
                  <EText k="meatballs.body" d="Five house meatballs, rolled by hand every day." />
                </p>
              </FadeIn>
              <FadeIn stagger delay={0.15} className="emporio-sauces-layout">
                <div
                  ref={display}
                  aria-hidden="true"
                  data-model-ready={modelReady}
                  className="emporio-sauces-display"
                >
                  <canvas ref={canvas} className="emporio-sauces-canvas" />
                  {/* Shown until the 3D ball is ready, or if WebGL is unavailable. */}
                  <div
                    className="emporio-meatball-fallback"
                    style={
                      {
                        "--meat": flavor.meat,
                        "--glaze": flavor.glaze,
                      } as CSSProperties
                    }
                  />
                </div>
                <div className="emporio-sauces-details">
                  <div className="emporio-sauces-notes">
                    {MEATBALL_FLAVORS.map((sauce, index) => (
                      <article
                        key={sauce.name}
                        className="emporio-sauce-note"
                        data-active={index === active}
                        inert={index !== active}
                      >
                        <h3 className="font-display leading-none">
                          <EText k={`meatballs.${index}.name`} d={sauce.name} />
                        </h3>
                        <p className="mt-3 font-body text-lg text-cream/85">
                          <EText k={`meatballs.${index}.note`} d={sauce.note} />
                        </p>
                        <div className="mt-5 flex flex-wrap items-center gap-2 font-sans text-sm">
                          <span className="inline-flex gap-0.5" aria-hidden="true">
                            {[1, 2, 3].map((level) => (
                              <i
                                key={level}
                                className={`${level <= sauce.heat ? "ph-fill text-cream" : "ph text-cream/35"} ph-flame`}
                              />
                            ))}
                          </span>
                          <span className="text-cream/80">{HEAT_LEVELS[sauce.heat]}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                  <nav
                    aria-label="Choose a meatball"
                    className="emporio-sauce-picker mt-5 flex flex-wrap gap-1.5 font-sans"
                  >
                    {MEATBALL_FLAVORS.map((sauce, index) => (
                      <button
                        type="button"
                        key={sauce.name}
                        aria-label={`Show ${names[index]}`}
                        aria-current={index === active ? "true" : undefined}
                        onClick={() => chooseSauce(index)}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </button>
                    ))}
                  </nav>
                </div>
              </FadeIn>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

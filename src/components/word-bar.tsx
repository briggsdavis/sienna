import { useEffect, useRef } from "react"

/**
 * Two oversized lines of words, separated by dots, alternating italic and upright.
 * As the page scrolls the top line slides right and the bottom line slides left;
 * each line repeats so it never runs out.
 */
export function WordBar({ lines }: { lines: readonly (readonly string[])[] }) {
  const bar = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = bar.current
    if (!el) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    const update = () => {
      frame = 0
      // Pixels scrolled past since the bar entered the screen.
      const shift = motion.matches
        ? 0
        : (window.innerHeight - el.getBoundingClientRect().top) * 0.45
      for (const line of el.querySelectorAll<HTMLElement>(".word-bar-line")) {
        const run = (line.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0
        if (!run) continue
        // Wrap by one run's width, starting two runs in so both edges stay covered.
        const direction = Number(line.dataset.direction)
        const offset = (((shift * direction) % run) + run) % run
        line.style.transform = `translate3d(${offset - 2 * run}px, 0, 0)`
      }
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
  }, [])

  return (
    <section
      ref={bar}
      aria-label={lines.flat().join(", ")}
      className="word-bar overflow-hidden bg-cream py-[clamp(2rem,5vw,4.5rem)] text-ink"
    >
      {lines.map((words, line) => (
        <div
          key={line}
          aria-hidden="true"
          className="word-bar-line"
          data-direction={line % 2 === 0 ? 1 : -1}
        >
          {/* Repeated so the line stays full whichever way it slides. */}
          {Array.from({ length: 6 }, (_, copy) => (
            <span key={copy} className="word-bar-run">
              {words.map((word, index) => (
                <span key={word} className="contents">
                  <span className={(index + line) % 2 === 0 ? "italic" : ""}>{word}</span>
                  <span className="word-bar-dot">•</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      ))}
    </section>
  )
}

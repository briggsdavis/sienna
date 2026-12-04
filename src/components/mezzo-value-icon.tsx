import { useEffect, useRef, type CSSProperties } from "react"

// Hand-drawn ink illustrations for Mezzo (the files in public/images).
// Each draws in the current text colour through a CSS mask.

const ASSETS = {
  pasta: 7, // plate of pasta with a fork
  oven: 14, // pizza fresh from the oven
  wine: 8, // glass of wine
  rack: 16, // folded, hand-made pasta
  pizza: 11, // whole pizza
  candle: 9, // dressed glass for a dinner out
  olives: 15, // bread and starters in a dish
  garlic: 6, // net of garlic and onions
  tomatoes: 3,
  cheese: 13, // meatballs in a pan
  basil: 12, // greens in a cup
  espresso: 5, // dessert cup
  lemon: 1,
  corkscrew: 8,
  stairs: 17,
  chalkboard: 10, // board of the day's plates
} as const

export type IconName = keyof typeof ASSETS

/** Marks an element with data-in-view when it scrolls into view. */
export function useInView<T extends Element>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!("IntersectionObserver" in window)) {
      el.setAttribute("data-in-view", "")
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.setAttribute("data-in-view", "")
        else if (entry.boundingClientRect.top > 0) el.removeAttribute("data-in-view")
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

export function MezzoValueIcon({
  name,
  className = "",
  delay = 0,
}: {
  name: IconName
  className?: string
  /** Seconds before the icon grows in. */
  delay?: number
}) {
  const ref = useInView<HTMLSpanElement>()
  const url = `url("/images/Asset%20${ASSETS[name]}.svg")`
  return (
    <span
      ref={ref}
      aria-hidden="true"
      style={
        {
          "--icon-delay": `${delay}s`,
          aspectRatio: "200 / 130",
          backgroundColor: "currentColor",
          maskImage: url,
          WebkitMaskImage: url,
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
          maskSize: "contain",
          WebkitMaskSize: "contain",
        } as CSSProperties
      }
      className={`grow-in block ${className}`}
    />
  )
}

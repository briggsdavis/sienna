import type { CSSProperties } from "react"

export const WORDMARK_SRC = "/images/brand/sienna-mercato-wordmark.svg"
/** Width / height of the trimmed wordmark artwork. */
export const WORDMARK_RATIO = 1990 / 486

/**
 * The Sienna Mercato wordmark, drawn as a mask so it takes the current text colour.
 * Size it with a height (or width) class; the other side follows the artwork's ratio.
 */
export function Wordmark({
  className = "",
  style,
  label = "Sienna Mercato",
}: {
  className?: string
  style?: CSSProperties
  /** Pass an empty string when the mark is decorative. */
  label?: string
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={`wordmark block bg-current ${className}`}
      style={{ aspectRatio: WORDMARK_RATIO, ...style }}
    />
  )
}

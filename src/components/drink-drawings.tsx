import type { ReactNode } from "react"

/**
 * Line drawings of the rooftop drinks, in the hand-inked style of the building drawing
 * on the home page: double-lined glass walls, a few glint strokes, no shading. They draw
 * in the current text colour. Each sits in a 400 x 500 box with the table line at 470.
 */
export type DrinkDrawingShape =
  | "beer"
  | "wine"
  | "cocktail"
  | "spirit"
  | "highball"
  | "sparkling"
  | "spritz"
  | "stein"

const DRAWINGS: Record<DrinkDrawingShape, ReactNode> = {
  // Pint glass with an overflowing head.
  beer: (
    <>
      <path d="M104 96 L128 452 M296 96 L272 452" />
      <path d="M116 112 L137 438 M284 112 L263 438" strokeWidth="2.5" />
      <ellipse cx="200" cy="96" rx="96" ry="14" />
      <path d="M128 452 C150 462 250 462 272 452" />
      <path d="M135 436 C160 444 240 444 265 436" strokeWidth="2.5" />
      <path d="M104 96 C96 74 120 56 142 64 C152 44 184 42 196 58 C210 40 246 44 254 62 C276 52 304 68 296 96" />
      <path d="M112 138 C135 130 150 146 172 138 C194 130 210 146 232 138 C252 131 270 144 289 136" />
      <path d="M146 176 L160 330 M160 190 L166 250" strokeWidth="3" />
      <circle cx="214" cy="262" r="4" />
      <circle cx="232" cy="318" r="3" />
      <circle cx="205" cy="368" r="5" />
      <circle cx="244" cy="214" r="3" />
      <path d="M70 470 L330 470" />
    </>
  ),
  // Wine glass, half full.
  wine: (
    <>
      <path d="M118 70 C110 170 130 260 200 268 C270 260 290 170 282 70" />
      <ellipse cx="200" cy="70" rx="82" ry="12" />
      <path d="M127 92 C122 170 140 246 200 252" strokeWidth="2.5" />
      <path d="M126 170 C150 182 250 182 275 170" />
      <path d="M126 170 C150 160 250 160 275 170" strokeWidth="2.5" />
      <path d="M192 268 L192 446 M208 268 L208 446" />
      <ellipse cx="200" cy="452" rx="74" ry="12" />
      <path d="M150 108 L156 150 M162 104 L165 124" strokeWidth="3" />
      <path d="M70 470 L330 470" />
    </>
  ),
  // Martini glass with an olive on a pick.
  cocktail: (
    <>
      <path d="M80 112 L200 266 L320 112" />
      <ellipse cx="200" cy="112" rx="120" ry="14" />
      <path d="M100 132 L200 252" strokeWidth="2.5" />
      <path d="M120 162 C160 172 240 172 280 162" />
      <path d="M193 266 L193 446 M207 266 L207 446" />
      <ellipse cx="200" cy="452" rx="72" ry="11" />
      <path d="M262 64 L206 196" />
      <circle cx="232" cy="134" r="17" />
      <circle cx="238" cy="130" r="5" />
      <path d="M140 140 L150 152" strokeWidth="3" />
      <path d="M70 470 L330 470" />
    </>
  ),
  // Rocks glass with a big cube.
  spirit: (
    <>
      <path d="M100 236 L112 452 M300 236 L288 452" />
      <path d="M112 252 L121 420 M288 252 L279 420" strokeWidth="2.5" />
      <ellipse cx="200" cy="236" rx="100" ry="15" />
      <path d="M112 452 C140 462 260 462 288 452" />
      <path d="M118 420 C150 430 250 430 282 420" />
      <path d="M106 318 C140 330 260 330 294 318" />
      <path d="M146 262 L236 252 L250 330 L160 342 Z" />
      <path d="M146 262 L162 248 L250 238 L236 252" strokeWidth="2.5" />
      <path d="M250 238 L264 316 L250 330" strokeWidth="2.5" />
      <path d="M134 356 L140 404" strokeWidth="3" />
      <path d="M70 470 L330 470" />
    </>
  ),
  // Tall glass over ice, with a straw and a lemon wheel.
  highball: (
    <>
      <path d="M132 88 L140 452 M268 88 L260 452" />
      <path d="M144 104 L150 436 M256 104 L250 436" strokeWidth="2.5" />
      <ellipse cx="200" cy="88" rx="68" ry="11" />
      <path d="M140 452 C160 460 240 460 260 452" />
      <path d="M136 150 C160 158 240 158 264 150" />
      <path d="M158 170 L204 164 L210 214 L164 220 Z M196 236 L240 228 L246 276 L202 284 Z M160 300 L204 294 L208 340 L164 346 Z" />
      <path d="M226 36 L212 330 M240 36 L226 330" />
      <circle cx="276" cy="92" r="34" />
      <circle cx="276" cy="92" r="26" strokeWidth="2.5" />
      <path
        d="M276 66 L276 118 M250 92 L302 92 M258 74 L294 110 M258 110 L294 74"
        strokeWidth="2"
      />
      <path d="M154 372 L158 420" strokeWidth="3" />
      <path d="M70 470 L330 470" />
    </>
  ),
  // Champagne flute with rising bubbles.
  sparkling: (
    <>
      <path d="M160 56 C150 150 156 230 200 268 C244 230 250 150 240 56" />
      <ellipse cx="200" cy="56" rx="40" ry="8" />
      <path d="M170 76 C163 150 170 216 200 246" strokeWidth="2.5" />
      <path d="M158 104 C175 112 225 112 242 104" />
      <path d="M194 268 L194 446 M206 268 L206 446" />
      <ellipse cx="200" cy="452" rx="62" ry="10" />
      <circle cx="196" cy="226" r="3" />
      <circle cx="206" cy="196" r="3.5" />
      <circle cx="194" cy="166" r="3" />
      <circle cx="210" cy="140" r="4" />
      <circle cx="198" cy="120" r="2.5" />
      <path d="M218 22 L226 8 M240 30 L254 20 M182 24 L172 10" strokeWidth="3" />
      <path d="M70 470 L330 470" />
    </>
  ),
  // Balloon glass with ice, an orange slice and a straw.
  spritz: (
    <>
      <path d="M100 86 C84 200 120 286 200 292 C280 286 316 200 300 86" />
      <ellipse cx="200" cy="86" rx="100" ry="14" />
      <path d="M112 110 C102 196 132 268 200 276" strokeWidth="2.5" />
      <path d="M96 150 C140 164 260 164 304 150" />
      <path d="M132 176 L176 168 L182 214 L138 222 Z M206 180 L252 176 L254 222 L210 226 Z M168 232 L210 228 L214 268 L172 272 Z" />
      <path d="M232 116 C260 96 300 104 312 132 C290 140 254 136 232 116 Z" />
      <path d="M238 118 C262 106 292 112 304 128" strokeWidth="2" />
      <path d="M150 30 L182 230 M164 28 L196 228" />
      <path d="M193 292 L193 446 M207 292 L207 446" />
      <ellipse cx="200" cy="452" rx="74" ry="12" />
      <path d="M70 470 L330 470" />
    </>
  ),
  // Beer stein with a handle, for Beer of the Month.
  stein: (
    <>
      <path d="M96 120 L104 448 M264 120 L256 448" />
      <path d="M108 136 L114 432 M252 136 L246 432" strokeWidth="2.5" />
      <ellipse cx="180" cy="120" rx="84" ry="14" />
      <path d="M104 448 C130 460 230 460 256 448" />
      <path d="M96 120 C88 92 116 76 138 86 C150 64 186 64 196 80 C214 62 250 70 252 90 C272 88 276 108 264 120" />
      <path d="M104 162 C130 154 150 168 176 160 C200 152 230 166 260 158" />
      <path d="M262 180 C330 176 344 214 342 270 C340 330 318 372 258 370" />
      <path d="M262 204 C310 204 320 232 318 272 C316 316 300 344 260 344" strokeWidth="2.5" />
      <path d="M140 200 L148 380 M180 200 L180 380 M220 200 L212 380" strokeWidth="2" />
      <circle cx="160" cy="300" r="4" />
      <circle cx="198" cy="252" r="3" />
      <path d="M50 470 L350 470" />
    </>
  ),
}

export function DrinkDrawing({
  shape,
  className = "",
  active,
}: {
  shape: DrinkDrawingShape
  className?: string
  /** For cross-fading sets: marks the drawing on show. */
  active?: boolean
}) {
  return (
    <svg
      viewBox="0 0 400 500"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-active={active}
      className={`drink-drawing ${className}`}
    >
      {DRAWINGS[shape]}
    </svg>
  )
}

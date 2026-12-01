import { EImage } from "@/components/editable"

export type MasonryPhoto = { src: string; alt: string }

/** Heights cycle per column so the grid looks laid by hand. Fractions of the column. */
const COLUMN_LAYOUTS = [
  [0.58, 0.42],
  [0.36, 0.64],
  [0.5, 0.5],
  [0.66, 0.34],
  [0.4, 0.6],
] as const

/**
 * A screen-tall masonry of photos drifting slowly left to right. Hovering a photo
 * brings it forward (15% larger) and blurs the rest.
 */
export function MasonryStrip({
  photos,
  contentKey,
  label,
}: {
  photos: readonly MasonryPhoto[]
  /** Prefix for the editable image keys. */
  contentKey: string
  label: string
}) {
  // Pair the photos into columns of two.
  const columns: { index: number; photo: MasonryPhoto }[][] = []
  photos.forEach((photo, index) => {
    if (index % 2 === 0) columns.push([])
    columns[columns.length - 1].push({ index, photo })
  })

  const run = (copy: boolean) =>
    columns.map((column, c) => (
      <div key={`${copy}-${c}`} className="masonry-column">
        {column.map(({ index, photo }, row) => (
          <div
            key={index}
            className="masonry-item"
            style={{ flexGrow: COLUMN_LAYOUTS[c % COLUMN_LAYOUTS.length][row] ?? 0.5 }}
          >
            <EImage k={`${contentKey}.${index}.image`} d={photo.src}>
              {(src) => (
                <img
                  src={src}
                  alt={copy ? "" : photo.alt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              )}
            </EImage>
          </div>
        ))}
      </div>
    ))

  return (
    <section aria-label={label} className="masonry-strip">
      <div className="masonry-track">
        {/* Two identical runs, so the drift loops without a seam. The copy stays
            hoverable (not inert), so every photo responds to the pointer. */}
        <div className="masonry-run">{run(false)}</div>
        <div className="masonry-run" aria-hidden="true">
          {run(true)}
        </div>
      </div>
    </section>
  )
}

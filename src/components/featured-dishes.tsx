import { ELink, EText } from "@/components/editable"
import { FadeIn } from "@/components/fade-in"
import { useFeatured } from "@/hooks/use-featured"
import { useScrollScale } from "@/hooks/use-scroll-scale"
import { FLOORS, type FloorId } from "@/lib/site"

/** A slight, fixed tilt per dish, alternating direction. */
const TILTS = [-2.2, 1.6, -1.1, 2.4, -1.7]

/**
 * The Featured dishes block on a restaurant page: up to five dishes picked on the
 * admin Featured page. Hidden until at least one is picked. Mezzo has its own version
 * with sample dishes (see pages/mezzo.tsx).
 */
export function FeaturedDishes({
  restaurant,
  className = "bg-cream text-ink",
  buttonClassName = "btn-lift group border border-ink/30 text-ink hover:border-ink hover:bg-ink hover:text-cream",
}: {
  restaurant: Exclude<FloorId, "mezzo">
  /** Section background and text colour. */
  className?: string
  buttonClassName?: string
}) {
  const dishesRef = useScrollScale<HTMLUListElement>()
  const picked = useFeatured(restaurant)?.pageFeatured
  if (!picked?.length) return null
  const titleId = `${restaurant}-featured-dishes`

  return (
    <section
      id="featured-dishes"
      aria-labelledby={titleId}
      className={`scroll-mt-20 py-16 md:py-24 ${className}`}
    >
      <div className="site-container">
        <FadeIn className="mb-8 flex flex-wrap items-end justify-between gap-5 md:mb-10" stagger>
          <h2
            id={titleId}
            className="font-display text-[clamp(2rem,calc(4vw*var(--site-type-scale)),3.5rem)] leading-none uppercase"
          >
            <EText k="featured.title" d="Featured dishes" words={0.12} />
          </h2>
          <ELink
            k="featured.link"
            label="View the full menu"
            href={FLOORS[restaurant].menuHref}
            className={buttonClassName}
          />
        </FadeIn>
        <ul
          ref={dishesRef}
          className="flex flex-wrap justify-center gap-x-[0.8rem] gap-y-[1.6rem] sm:gap-x-[1.2rem]"
        >
          {picked.map((dish, index) => (
            <li
              key={dish._id}
              className="w-[calc(50%-0.4rem)] text-center sm:w-[calc(50%-0.6rem)] md:w-[calc((100%-2.4rem)/3)] lg:w-[calc((100%-4.8rem)/5)]"
            >
              <div
                data-scroll-scale
                className="aspect-[4/5]"
                style={{ rotate: `${TILTS[index % TILTS.length]}deg` }}
              >
                <div className="relative h-full overflow-hidden bg-paper-deep shadow-[0_6px_14px_-6px_rgba(26,18,11,0.4)] motion-safe:[scale:var(--scroll-image-scale,1)]">
                  {dish.image && (
                    <img
                      src={dish.image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
              </div>
              <h3 className="mt-4 font-display text-xl leading-tight">{dish.name}</h3>
              {dish.desc && (
                <p className="mx-auto mt-2 max-w-[16rem] font-body text-sm leading-relaxed opacity-75">
                  {dish.desc}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

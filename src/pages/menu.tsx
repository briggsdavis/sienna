import { useQuery } from "convex/react"
import { Link, useParams } from "react-router"
import { EImage, PageContent } from "@/components/editable"
import { ExternalLink } from "@/components/external-link"
import { PageHero } from "@/components/hero"
import {
  MENU_THEMES,
  MenuSections,
  SectionChips,
  sectionTone,
  type MenuSection,
} from "@/components/menu-view"
import { ReserveLink, useReservation, useSettings } from "@/components/reserve"
import { SectionBreak } from "@/components/section-break"
import { Seo, restaurantJsonLd } from "@/components/seo"
import { WordReveal } from "@/components/word-reveal"
import { PAGE_SEO } from "@/lib/pages"
import { FLOORS, unsplash, type FloorId } from "@/lib/site"
import { formatPrice, WEEKDAYS_LONG } from "@/lib/util"
import { NotFound } from "@/pages/not-found"
import { api } from "../../convex/_generated/api"
import { MENUS } from "../../convex/seedData"

/**
 * The first sections of each menu, shown until real sections are added in the admin.
 * Mezzo gets six so its cream and dark red sections alternate a few times.
 */
function sampleSections(menu: FloorId) {
  return MENUS[menu].slice(0, menu === "mezzo" ? 6 : 2).map((section, sectionIndex) => ({
    _id: `sample-${sectionIndex}`,
    _creationTime: 0,
    menu,
    title: section.title,
    subtitle: section.subtitle,
    order: sectionIndex,
    image: null,
    items: section.items.map((item, itemIndex) => ({
      ...item,
      imageUrl: undefined,
      _id: `sample-${sectionIndex}-${itemIndex}`,
      _creationTime: 0,
      menu,
      sectionId: `sample-${sectionIndex}`,
      available: true,
      hidden: false,
      order: itemIndex,
      image: null,
    })),
  })) as unknown as MenuSection[]
}

/** Hero photo for each menu page. */
const MENU_HERO_IMAGES: Record<FloorId, { src: string; position?: string }> = {
  emporio: { src: unsplash("1515516969-d4008cc6241a", 2400, 80) },
  mezzo: {
    src: "/images/mezzo/gemelli-vodka.webp",
    position: "object-[center_58%]",
  },
  tetto: { src: unsplash("1570560258879-af7f8e1447ac", 2400, 80) },
}

const JSON_LD = Object.fromEntries(
  (Object.keys(FLOORS) as FloorId[]).map((id) => [
    id,
    restaurantJsonLd({
      name: `${FLOORS[id].name} at Sienna Mercato`,
      path: FLOORS[id].href,
      menuPath: FLOORS[id].menuHref,
      reservations: id === "mezzo",
    }),
  ]),
) as Record<FloorId, object>

function isFloor(value: string | undefined): value is FloorId {
  return value === "emporio" || value === "mezzo" || value === "tetto"
}

export function MenuPage() {
  const { restaurant } = useParams()
  if (!isFloor(restaurant)) return <NotFound />
  return <Menu key={restaurant} restaurant={restaurant} />
}

function Menu({ restaurant }: { restaurant: FloorId }) {
  const loaded = useQuery(api.menus.get, { menu: restaurant })
  const sections = loaded?.length === 0 ? sampleSections(restaurant) : loaded
  const floor = FLOORS[restaurant]
  const t = MENU_THEMES[restaurant]
  const mezzo = restaurant === "mezzo"
  const settings = useSettings()
  const reservation = useReservation(restaurant)
  const showReserve = reservation?.mode !== "walkin"
  const pickupUrl = mezzo ? undefined : settings?.orderUrl

  return (
    <PageContent page={`menu-${restaurant}`}>
      <div className={`type-${restaurant} min-h-screen ${t.page}`}>
        <Seo path={floor.menuHref} {...PAGE_SEO[floor.menuHref]} jsonLd={JSON_LD[restaurant]} />
        <MenuHero restaurant={restaurant} showReserve={showReserve} pickupUrl={pickupUrl} />

        {sections && sections.length > 0 && (
          <nav
            // Same colour as the first section, and it scrolls away with the page.
            className={sectionTone(restaurant, 0, sections.length).navBg}
            aria-label="Menu sections"
          >
            <div className="mx-auto max-w-[1400px] overflow-x-auto px-6 py-4 lg:px-12">
              <SectionChips
                restaurant={restaurant}
                sections={sections}
                onCream={!sectionTone(restaurant, 0, sections.length).dark}
              />
            </div>
          </nav>
        )}

        <div>
          {sections === undefined ? (
            <div className="h-[60vh]" />
          ) : sections.length === 0 ? (
            <p className={`py-20 text-center font-body text-xl ${t.muted}`}>
              The menu is being updated. Check back soon.
            </p>
          ) : (
            <>
              <MenuSpecials restaurant={restaurant} />
              <MenuSections restaurant={restaurant} sections={sections} />
            </>
          )}
          {mezzo && (
            <SectionBreak
              icon="wine"
              className="mx-auto max-w-[1400px] px-6 pt-14 text-cream/80 md:pt-20 lg:px-12"
            />
          )}
          <p className={`mx-auto max-w-[1400px] px-6 py-10 font-body text-sm lg:px-12 ${t.muted}`}>
            {mezzo ? (
              <WordReveal text="Menu and prices change with the season. Please let your server know about any allergies." />
            ) : (
              "Menu and prices change with the season. Please let your server know about any allergies."
            )}
          </p>
        </div>
      </div>
    </PageContent>
  )
}

const MENU_ORDER: FloorId[] = ["emporio", "mezzo", "tetto"]

/** Quiet arrows at the hero's edges to step to the previous or next floor's menu. */
/** An arrow to the previous (-1) or next (1) floor's menu, sat beside the hero buttons. */
function MenuArrow({ restaurant, direction }: { restaurant: FloorId; direction: 1 | -1 }) {
  const index = MENU_ORDER.indexOf(restaurant)
  const floor = FLOORS[MENU_ORDER[(index + 3 + direction) % 3]]
  return (
    <Link
      to={floor.menuHref}
      aria-label={`${floor.name} menu`}
      className="menu-arrow group relative flex shrink-0 flex-col items-center"
    >
      <span className="grid size-11 place-items-center rounded-full bg-cream text-ink shadow-sm transition-colors group-hover:bg-sienna group-hover:text-cream">
        <i
          aria-hidden="true"
          className={`ph ${direction < 0 ? "ph-arrow-left" : "ph-arrow-right"} text-lg`}
        />
      </span>
      {/* The name shows under the arrow on hover. */}
      <span className="menu-arrow-label absolute top-full mt-2 font-serif text-2xs tracking-[0.25em] whitespace-nowrap text-cream uppercase">
        {floor.name} menu
      </span>
    </Link>
  )
}

function MenuHero({
  restaurant,
  showReserve,
  pickupUrl,
}: {
  restaurant: FloorId
  showReserve: boolean
  pickupUrl?: string
}) {
  const floor = FLOORS[restaurant]
  const image = MENU_HERO_IMAGES[restaurant]
  // Mezzo keeps its own fill-from-the-bottom buttons; the other menus fade colour.
  const mezzo = restaurant === "mezzo"
  const cream = mezzo
    ? "btn-lift btn-fill bg-cream text-ink"
    : "btn-lift bg-paper text-ink hover:bg-sienna hover:text-cream"
  // View the Restaurant: cream on Mezzo, red on Emporio and Il Tetto.
  const restaurantLink = mezzo ? cream : "btn-lift bg-sienna text-cream hover:bg-ink"
  return (
    <EImage k="hero.image" d={image.src}>
      {(src) => (
        <PageHero
          image={{ src, alt: "", className: src === image.src ? (image.position ?? "") : "" }}
          overlay={
            <div className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/50 to-ink/25" />
          }
          viewportHeight={60}
          bottomPadding="pb-8"
        >
          <div className="my-auto flex flex-col items-center gap-4 text-center text-cream">
            {/* Mezzo's menu leads with its name alone, at twice the size. */}
            {!mezzo && (
              <Link to={floor.href} aria-label={`${floor.name} home`} className="block">
                <img
                  src={floor.logo}
                  alt=""
                  className="h-[clamp(2.75rem,7svh,4.5rem)] w-auto max-w-[55vw] object-contain brightness-0 invert transition-opacity hover:opacity-80"
                />
              </Link>
            )}
            <h1
              className={`text-hero-shadow font-display leading-none ${
                // Mouse Deco's word space is wide, so Mezzo's title tightens it.
                mezzo
                  ? "text-[clamp(3.4rem,8.25vw,7.1rem)] [word-spacing:-0.18em]"
                  : "text-[clamp(2.25rem,5.5vw,4.75rem)]"
              }`}
            >
              <WordReveal text={`${floor.name} Menu`} delay={0.2} step={0.1} />
            </h1>
            <div className="mt-1 flex items-center justify-center gap-3">
              <MenuArrow restaurant={restaurant} direction={-1} />
              <div className="flex flex-wrap justify-center gap-3">
                {showReserve && (
                  <ReserveLink restaurant={restaurant} className={cream}>
                    Reserve
                  </ReserveLink>
                )}
                {pickupUrl && (
                  <ExternalLink href={pickupUrl} className={cream}>
                    Order pickup
                  </ExternalLink>
                )}
                <Link to={floor.href} className={restaurantLink}>
                  View the Restaurant
                </Link>
              </div>
              <MenuArrow restaurant={restaurant} direction={1} />
            </div>
          </div>
        </PageHero>
      )}
    </EImage>
  )
}

/** The restaurant's daily specials, at the top of its menu, each with its days. */
function MenuSpecials({ restaurant }: { restaurant: FloorId }) {
  const specials = useQuery(api.specials.list, { restaurant })
  const t = MENU_THEMES[restaurant]
  if (!specials?.length) return null
  const today = new Date().getDay()
  return (
    <section
      id="daily-specials"
      className="mx-auto max-w-[1400px] scroll-mt-20 px-6 py-14 lg:px-12"
    >
      <h2 className={`font-display text-[clamp(2rem,4vw,3.5rem)] leading-none ${t.accent}`}>
        Daily Specials
      </h2>
      <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {specials.map((special) => (
          <li key={special._id}>
            {special.image && (
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={special.image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="mt-4 flex items-baseline justify-between gap-4">
              <h3 className="font-display text-2xl leading-tight">{special.name}</h3>
              {special.price && (
                <span className={`font-serif text-lg tabular-nums ${t.price}`}>
                  {formatPrice(special.price)}
                </span>
              )}
            </div>
            <p className={`mt-1 font-body text-xs tracking-wide uppercase ${t.muted}`}>
              {special.days.length === 7
                ? "Every day"
                : [...special.days]
                    .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
                    .map((d) => (d === today ? `${WEEKDAYS_LONG[d]} (today)` : WEEKDAYS_LONG[d]))
                    .join(" · ")}
            </p>
            {special.desc && (
              <p className={`mt-2 font-body text-sm leading-relaxed ${t.muted}`}>{special.desc}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

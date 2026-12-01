import { useQuery } from "convex/react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router"
import { QuantityStepper } from "@/components/cart"
import { EImage, EText, PageContent } from "@/components/editable"
import { FadeIn } from "@/components/fade-in"
import { PageHero } from "@/components/hero"
import type { MenuSection } from "@/components/menu-view"
import { Seo } from "@/components/seo"
import { FEES } from "@/content/catering"
import { useCart } from "@/lib/cart"
import { PAGE_SEO } from "@/lib/pages"
import { FLOORS, unsplash } from "@/lib/site"
import { money } from "@/lib/util"
import { api } from "../../convex/_generated/api"
import type { Id } from "../../convex/_generated/dataModel"

type CateringItem = MenuSection["items"][number]
type KitchenFilter = "emporio" | "mezzo" | "all"
type Sort = "recommended" | "price-asc" | "price-desc"
type Filters = { category: Id<"menuSections"> | "all"; kitchen: KitchenFilter; priceMax: number }

const PRICE_MIN = 20
const PRICE_MAX = 250

function orderOption(item: CateringItem) {
  return item.options?.reduce<{ index: number; label: string; price: number } | undefined>(
    (lowest, option, index) =>
      !lowest || option.price < lowest.price ? { ...option, index } : lowest,
    undefined,
  )
}

/** Shown until real catering items are added in the admin. Samples can't be ordered. */
function sampleItem(
  section: string,
  id: string,
  name: string,
  kitchen: "emporio" | "mezzo",
  options: { label: string; price: number }[],
  image: string,
  serves: string,
  extra: { desc?: string; stickers?: string[] } = {},
) {
  return {
    _id: `sample-${id}`,
    _creationTime: 0,
    menu: "catering",
    sectionId: `sample-${section}`,
    name,
    kitchen,
    options,
    serves,
    image,
    ...extra,
    available: true,
    hidden: false,
    order: 0,
  } as unknown as CateringItem
}

const SAMPLE_SECTIONS = [
  {
    _id: "sample-trays",
    _creationTime: 0,
    menu: "catering",
    title: "Party Trays",
    order: 0,
    image: null,
    items: [
      sampleItem(
        "trays",
        "meatballs",
        "Classic Meatball Tray",
        "emporio",
        [
          { label: "Half tray (25 balls)", price: 85 },
          { label: "Full tray (50 balls)", price: 160 },
        ],
        "/images/mezzo/meatballs-al-forno.webp",
        "Serves 10 to 20",
        {
          desc: "House meatballs in marinara with parmesan and basil. Pick any of the ten sauces.",
          stickers: ["Bestseller"],
        },
      ),
      sampleItem(
        "trays",
        "shells",
        "Stuffed Shells",
        "mezzo",
        [
          { label: "Half tray", price: 70 },
          { label: "Full tray", price: 130 },
        ],
        "/images/mezzo/stuffed-shells.webp",
        "Serves 10 to 20",
        { desc: "Jumbo shells filled with ricotta and baked in marinara under mozzarella." },
      ),
      sampleItem(
        "trays",
        "lasagna",
        "Lasagna al Forno",
        "mezzo",
        [
          { label: "Half tray", price: 90 },
          { label: "Full tray", price: 170 },
        ],
        "/images/mezzo/lasagna.webp",
        "Serves 10 to 20",
        { desc: "Layers of fresh pasta, bolognese, béchamel and parmesan, baked to order." },
      ),
    ],
  },
  {
    _id: "sample-boards",
    _creationTime: 0,
    menu: "catering",
    title: "Boards & Sweets",
    order: 1,
    image: null,
    items: [
      sampleItem(
        "boards",
        "crostini",
        "Ricotta Crostini Platter",
        "mezzo",
        [{ label: "24 pieces", price: 55 }],
        "/images/mezzo/ricotta-radish-crostini.webp",
        "Serves 8 to 12",
        { desc: "Grilled bread with whipped ricotta, radish, greens and sea salt." },
      ),
      sampleItem(
        "boards",
        "tortino",
        "Chocolate Tortino Box",
        "mezzo",
        [{ label: "12 cakes", price: 48 }],
        "/images/mezzo/chocolate-tortino.webp",
        "Serves 12",
        { desc: "Warm chocolate cakes with molten centres, boxed with vanilla cream." },
      ),
    ],
  },
] as unknown as MenuSection[]

const isSampleItem = (item: CateringItem) => String(item._id).startsWith("sample-")

function displayPrice(item: CateringItem) {
  return orderOption(item)?.price ?? Number.POSITIVE_INFINITY
}

export function Catering() {
  return (
    <PageContent page="catering">
      <div className="relative">
        <Seo path="/catering" {...PAGE_SEO["/catering"]} />
        <Hero />
        <Shop />
        <Fees />
      </div>
    </PageContent>
  )
}

function Hero() {
  return (
    <EImage k="hero.image" d={unsplash("1555396273-367ea4eb4db5", 2400, 80)}>
      {(src) => (
        <PageHero
          image={{
            src,
            alt: "A spread of Italian catering dishes from Sienna Mercato",
            className: "opacity-75",
          }}
          overlay={<div className="absolute inset-0 bg-black/62" />}
          viewportHeight={60}
        >
          <div className="flex items-center justify-center gap-[clamp(1rem,4vw,3.5rem)]">
            <img
              src={FLOORS.emporio.logo}
              alt="Emporio"
              className="rise h-[clamp(3rem,9vw,7.8rem)] w-auto shrink-0 object-contain brightness-0 invert"
              style={{ animationDelay: "0.1s" }}
            />
            <h1
              className="rise text-hero-shadow font-display text-[clamp(3.5rem,calc(9.8vw*var(--site-type-scale)),8.4rem)] leading-[0.88] tracking-tight text-cream uppercase"
              style={{ animationDelay: "0.25s" }}
            >
              <EText k="hero.title" d="Catering" />
            </h1>
            <img
              src={FLOORS.mezzo.logo}
              alt="Mezzo"
              className="rise h-[clamp(3rem,9vw,7.8rem)] w-auto shrink-0 object-contain brightness-0 invert"
              style={{ animationDelay: "0.1s" }}
            />
          </div>
        </PageHero>
      )}
    </EImage>
  )
}

function Shop() {
  const loaded = useQuery(api.menus.get, { menu: "catering" })
  const sections = loaded?.length === 0 ? SAMPLE_SECTIONS : loaded
  const [filters, setFilters] = useState<Filters>({
    category: "all",
    kitchen: "all",
    priceMax: PRICE_MAX,
  })
  const [sort, setSort] = useState<Sort>("recommended")
  const [openItem, setOpenItem] = useState<CateringItem | null>(null)

  const all = useMemo(() => (sections ?? []).flatMap((section) => section.items), [sections])

  const filtered = useMemo(() => {
    const { category, kitchen, priceMax } = filters
    const items = (sections ?? [])
      .filter((section) => category === "all" || section._id === category)
      .flatMap((section) => section.items)
      .filter(
        (item) =>
          (kitchen === "all" || item.kitchen === kitchen) &&
          (priceMax >= PRICE_MAX || displayPrice(item) <= priceMax),
      )
    if (sort === "price-asc") items.sort((a, b) => displayPrice(a) - displayPrice(b))
    if (sort === "price-desc") items.sort((a, b) => displayPrice(b) - displayPrice(a))
    return items
  }, [sections, filters, sort])

  const updateFilters = (changes: Partial<Filters>) =>
    setFilters((current) => ({ ...current, ...changes }))

  return (
    <section
      id="shop"
      aria-label="Catering menu"
      className="relative scroll-mt-24 bg-paper py-12 lg:py-16"
    >
      <div className="mx-auto max-w-[1600px] px-6 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-[260px_1fr] lg:gap-16">
          <Sidebar
            sections={sections ?? []}
            total={all.length}
            filters={filters}
            onChange={updateFilters}
          />

          <div>
            <div className="mb-8 flex justify-end">
              <label className="flex items-center gap-3 font-body text-sm text-ink-soft">
                <span className="font-serif text-xs tracking-[0.3em] uppercase">Sort</span>
                <span className="relative inline-flex">
                  {/* The Akzidenz offset keeps the capitals centred in the pill (see .pill-text). */}
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as Sort)}
                    className="pill-text min-h-10 cursor-pointer appearance-none rounded-full bg-sienna pr-11 pl-4 font-serif text-xs tracking-[0.18em] text-cream uppercase transition-colors duration-300 hover:bg-ink"
                  >
                    <option value="recommended">Recommended</option>
                    <option value="price-asc">Price: low to high</option>
                    <option value="price-desc">Price: high to low</option>
                  </select>
                  <i
                    aria-hidden="true"
                    className="ph ph-caret-down pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-cream"
                  />
                </span>
              </label>
            </div>

            {sections === undefined ? (
              <div className="h-96" />
            ) : filtered.length === 0 ? (
              <div className="border border-dashed border-ink/20 px-6 py-20 text-center">
                <div className="font-display text-3xl text-ink">Nothing matches.</div>
                <p className="mt-2 font-body text-ink-soft">Loosen the filters and try again.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((item) => (
                  <ProductCard key={item._id} item={item} onOpen={() => setOpenItem(item)} />
                ))}
              </div>
            )}

            <p className="mt-12 font-body text-sm text-ink-soft">
              Prices shown are estimates before gratuity, delivery and serviceware. Sending a
              request doesn't place or pay for an order. Our events team confirms availability and
              final pricing.
            </p>
          </div>
        </div>
      </div>
      {openItem && <DishModal item={openItem} onClose={() => setOpenItem(null)} />}
    </section>
  )
}

function Sidebar({
  sections,
  total,
  filters,
  onChange,
}: {
  sections: MenuSection[]
  total: number
  filters: Filters
  onChange: (changes: Partial<Filters>) => void
}) {
  const categories = [
    { id: "all" as const, label: "All Catering", count: total },
    ...sections.map((s) => ({ id: s._id, label: s.title, count: s.items.length })),
  ]
  return (
    <aside className="lg:sticky lg:top-28 lg:self-start">
      {/* The cart leads the sidebar so it stays in view while the sidebar is pinned. */}
      <SidebarCart />
      <div className="mb-10">
        <h3 className="font-display text-3xl text-ink">Browse by</h3>
        <div className="mt-3 h-px w-full bg-ink/15" />
        <ul className="mt-5 space-y-3 font-body text-lg">
          {categories.map((category) => {
            const active = category.id === filters.category
            return (
              <li key={category.id}>
                <button
                  onClick={() => onChange({ category: category.id })}
                  className={`group inline-flex items-baseline gap-3 text-left transition-colors hover:bg-transparent ${
                    active ? "text-sienna" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  <span
                    className={`font-serif text-xs tabular-nums ${
                      active ? "text-sienna" : "text-ink-soft/50"
                    }`}
                  >
                    {String(category.count).padStart(2, "0")}
                  </span>
                  {/* An underline draws in on hover and stays on the active category. */}
                  <span
                    className={`nav-underline group-hover:[background-size:100%_1px] ${active ? "[background-size:100%_1px]" : ""}`}
                  >
                    {category.label}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="mb-10">
        <h3 className="font-display text-3xl text-ink">Filter by</h3>
        <div className="mt-3 h-px w-full bg-ink/15" />

        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between font-serif text-xs tracking-[0.3em] text-ink-soft uppercase">
            <span>Kitchen</span>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Kitchen">
            {(["all", "emporio", "mezzo"] as const).map((kitchen) => (
              <button
                key={kitchen}
                type="button"
                aria-pressed={filters.kitchen === kitchen}
                onClick={() => onChange({ kitchen })}
                className={`pill-text cursor-pointer rounded-full border px-3 font-serif text-2xs tracking-[0.12em] uppercase transition-colors duration-300 ${
                  filters.kitchen === kitchen
                    ? "border-sienna bg-sienna text-white"
                    : "border-ink text-ink hover:bg-ink hover:text-cream"
                }`}
              >
                {kitchen === "all" ? "Both" : kitchen}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between font-serif text-xs tracking-[0.3em] text-ink-soft uppercase">
            <span>Max price</span>
            <span className="text-sienna tabular-nums">
              {filters.priceMax >= PRICE_MAX ? "Any" : `$${filters.priceMax}`}
            </span>
          </div>
          <input
            type="range"
            min={PRICE_MIN}
            max={PRICE_MAX}
            step={5}
            value={filters.priceMax}
            onChange={(e) => onChange({ priceMax: Number(e.target.value) })}
            className="catering-range w-full"
            aria-label="Maximum price"
          />
          <div className="mt-2 flex justify-between font-body text-xs text-ink-soft/70 tabular-nums">
            <span>${PRICE_MIN}</span>
            <span>${PRICE_MAX}+</span>
          </div>
        </div>
      </div>
    </aside>
  )
}

/** The cart at a glance, under the filters, with the way to checkout. */
function SidebarCart() {
  const { lines, count, subtotal, setOpen } = useCart()
  return (
    <div className="mb-10">
      <h3 className="font-display text-3xl text-ink">Your cart</h3>
      <div className="mt-3 h-px w-full bg-ink/15" />
      {lines.length === 0 ? (
        <p className="mt-5 font-body text-sm leading-relaxed text-ink-soft">
          Nothing yet. Pick a dish and a size to add it.
        </p>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-ink/10">
            {lines.map((line) => (
              <li
                key={`${line.itemId}-${line.optionIndex}`}
                className="flex items-baseline justify-between gap-3 py-2.5 font-body text-sm"
              >
                <span className="min-w-0 text-ink">
                  <span className="tabular-nums">{line.quantity} × </span>
                  {line.name}
                  <span className="block text-xs text-ink-soft">{line.optionLabel}</span>
                </span>
                <span className="text-ink tabular-nums">{money(line.price * line.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-baseline justify-between border-t border-ink/15 pt-3">
            <span className="font-serif text-xs tracking-[0.3em] text-ink-soft uppercase">
              Subtotal ({count})
            </span>
            <span className="font-display text-2xl text-ink tabular-nums">{money(subtotal)}</span>
          </div>
          <Link
            to="/catering/checkout"
            className="btn-lift mt-5 w-full bg-sienna text-cream hover:bg-ink"
          >
            Proceed to checkout
            <i aria-hidden="true" className="ph ph-arrow-right text-sm" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-3 w-full font-serif text-xs tracking-[0.25em] text-ink-soft uppercase hover:bg-transparent hover:text-sienna"
          >
            Edit cart
          </button>
        </>
      )}
    </div>
  )
}

/** Emporio dishes use the regular red, Mezzo dishes Mezzo's darker red. */
function kitchenTone(item: CateringItem) {
  return item.kitchen === "mezzo" ? "bg-sienna-deep" : "bg-sienna"
}

/** Labels that hang from the top of a dish photo, like tags on a string. */
function Stickers({ item }: { item: CateringItem }) {
  if (!item.stickers?.length) return null
  return (
    <div className="pointer-events-none absolute top-0 left-4 z-10 flex gap-1.5">
      {item.stickers.map((label) => (
        <span
          key={label}
          className={`rounded-b-xl px-3 pt-[calc(0.7rem+0.11em)] pb-[calc(0.55rem-0.11em)] font-serif text-2xs leading-none tracking-[0.2em] text-cream uppercase shadow-md ${kitchenTone(item)}`}
        >
          {label}
        </span>
      ))}
    </div>
  )
}

function ProductCard({ item, onOpen }: { item: CateringItem; onOpen: () => void }) {
  const option = orderOption(item)
  const orderable = item.available && !!option

  return (
    <article className={`group relative flex h-full flex-col ${orderable ? "" : "opacity-60"}`}>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`See ${item.name}`}
        className="relative block aspect-square w-full hover:bg-transparent"
      >
        {/* Absolutely placed, so the photo never stretches the square. */}
        <span className="photo-frame absolute inset-0 block overflow-hidden rounded-2xl bg-paper-deep/50">
          {item.image && (
            <img
              src={item.image}
              alt={item.name}
              loading="lazy"
              className="dish-img h-full w-full object-cover"
            />
          )}
        </span>
        <Stickers item={item} />
      </button>

      <div className="mt-4 flex flex-1 flex-col px-1 text-center">
        {/* The name stays on one line; the price sits under it. */}
        <h3 className="truncate text-xl leading-tight font-bold text-ink xl:text-2xl">
          <button
            type="button"
            onClick={onOpen}
            title={item.name}
            className="max-w-full truncate transition-colors group-hover:text-sienna hover:bg-transparent"
          >
            {item.name}
          </button>
        </h3>
        {option && (
          <span className="mt-1 font-serif text-base text-ink tabular-nums">
            {money(option.price)}
          </span>
        )}
        {item.desc && (
          <p className="mt-2 line-clamp-2 font-body text-sm leading-snug text-ink-soft">
            {item.desc}
          </p>
        )}
        <div className="mt-auto pt-4">
          {orderable ? (
            // A size has to be picked first, so this opens the dish.
            <button
              type="button"
              onClick={onOpen}
              className={`btn-lift w-full text-cream hover:bg-ink ${kitchenTone(item)}`}
            >
              Add to cart
            </button>
          ) : (
            <div className="btn-lift w-full border border-ink/20 text-ink-soft">
              Currently unavailable
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

/** A dish up close: photo, description, size and quantity, and Add to cart. */
function DishModal({ item, onClose: close }: { item: CateringItem; onClose: () => void }) {
  const { add } = useCart()
  // Fades in on open; on close it fades out first, then unmounts.
  const [leaving, setLeaving] = useState(false)
  const onClose = useCallback(() => setLeaving(true), [])
  useEffect(() => {
    if (!leaving) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const timer = window.setTimeout(close, reduce ? 0 : 260)
    return () => window.clearTimeout(timer)
  }, [leaving, close])
  const options = item.options ?? []
  const [optionIndex, setOptionIndex] = useState(orderOption(item)?.index ?? 0)
  const [quantity, setQuantity] = useState(1)
  const option = options[optionIndex]
  const sample = isSampleItem(item)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  const addToCart = () => {
    if (!option || !item.available || sample) return
    add({
      itemId: item._id,
      optionIndex,
      quantity,
      name: item.name,
      optionLabel: option.label,
      price: option.price,
      image: item.image,
    })
    onClose()
  }

  return (
    <div
      data-leaving={leaving || undefined}
      className="dish-modal-backdrop fixed inset-0 z-[130] flex items-center justify-center bg-ink/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dish-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="dish-modal relative grid max-h-[94svh] w-full max-w-[67.2rem] overflow-y-auto rounded-2xl bg-paper text-ink shadow-2xl md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-20 grid size-10 place-items-center rounded-full bg-paper/90 text-ink"
        >
          <i aria-hidden="true" className="ph ph-x text-xl" />
        </button>
        <div className="relative m-3 aspect-square overflow-hidden rounded-xl bg-paper-deep md:mr-0 md:aspect-auto md:min-h-[calc(100%-1.5rem)]">
          {item.image && (
            <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
          )}
          <Stickers item={item} />
        </div>
        <div className="flex flex-col p-7 sm:p-9">
          <h2 id="dish-modal-title" className="text-3xl leading-tight font-bold">
            {item.name}
          </h2>
          {item.kitchen && (
            <p className="mt-1 font-serif text-xs tracking-[0.25em] text-ink-soft uppercase">
              From {FLOORS[item.kitchen].name}
            </p>
          )}
          {item.desc && <p className="mt-4 font-body leading-relaxed text-ink-soft">{item.desc}</p>}
          {(item.serves || item.note) && (
            <p className="mt-3 font-body text-sm text-ink-soft">
              {[item.serves, item.note].filter(Boolean).join(" • ")}
            </p>
          )}

          <label className="mt-7 block">
            <span className="mb-2 block font-serif text-xs tracking-[0.3em] text-ink-soft uppercase">
              Size
            </span>
            <span className="relative block">
              <select
                value={optionIndex}
                onChange={(e) => setOptionIndex(Number(e.target.value))}
                className="w-full cursor-pointer appearance-none rounded-xl border border-ink/20 bg-cream py-3 pr-10 pl-4 font-body text-base text-ink"
              >
                {options.map((o, index) => (
                  <option key={o.label} value={index}>
                    {o.label}: {money(o.price)}
                  </option>
                ))}
              </select>
              <i
                aria-hidden="true"
                className="ph ph-caret-down pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
              />
            </span>
          </label>

          <div className="mt-5 flex items-center justify-between gap-4">
            <QuantityStepper value={quantity} onChange={(q) => setQuantity(Math.max(1, q))} />
            {option && (
              <span className="font-display text-3xl tabular-nums">
                {money(option.price * quantity)}
              </span>
            )}
          </div>

          <div className="mt-auto pt-7">
            <button
              type="button"
              onClick={addToCart}
              disabled={!option || !item.available || sample}
              className={`btn-lift w-full text-cream hover:bg-ink disabled:opacity-60 ${kitchenTone(item)}`}
            >
              <i aria-hidden="true" className="ph ph-shopping-bag text-base" />
              Add to cart
            </button>
            {sample && (
              <p className="mt-3 text-center font-body text-xs text-ink-soft">
                This is a sample dish. Add catering items in the admin to take orders.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Fees() {
  return (
    <section className="relative bg-paper-deep/40 py-16">
      <div className="mx-auto max-w-[1600px] px-6 lg:px-12">
        <FadeIn>
          <div className="grid gap-px bg-ink/15 sm:grid-cols-2 lg:grid-cols-4">
            {FEES.map((fee) => (
              <div key={fee.label} className="flex items-center gap-5 bg-paper p-6">
                <i className={`ph-duotone ${fee.icon} text-3xl text-sienna`} />
                <div>
                  <div className="font-display text-2xl leading-none text-ink">{fee.value}</div>
                  <div className="mt-1 font-body text-sm text-ink-soft">{fee.label}</div>
                </div>
              </div>
            ))}
          </div>
        </FadeIn>

        <div className="mt-8 flex flex-wrap items-center gap-6 font-body text-sm text-ink-soft">
          <span className="flex items-center gap-2">
            <i className="ph ph-clock text-sienna" />
            Forty-eight hours notice for all catering requests.
          </span>
          <span className="flex items-center gap-2">
            <i className="ph ph-map-pin text-sienna" />
            Delivery to downtown Pittsburgh and surrounding areas.
          </span>
        </div>
      </div>
    </section>
  )
}

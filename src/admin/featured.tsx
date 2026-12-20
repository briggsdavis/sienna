import { useMutation, useQuery } from "convex/react"
import { useMemo, useState } from "react"
import { SpecialsCard } from "@/admin/specials"
import { Card, ErrorText, IconButton, Input, Loading, Modal, PageHeader } from "@/admin/ui"
import { errorMessage } from "@/lib/util"
import { api } from "../../convex/_generated/api"
import type { Doc } from "../../convex/_generated/dataModel"

type Restaurant = "emporio" | "mezzo" | "tetto"
type Placement = NonNullable<Doc<"menuItems">["placements"]>[number]
type Item = Doc<"menuItems"> & { image: string | null }

const RESTAURANTS: { id: Restaurant; name: string }[] = [
  { id: "emporio", name: "Emporio" },
  { id: "mezzo", name: "Mezzo" },
  { id: "tetto", name: "Il Tetto" },
]

/** The featured spots each restaurant has, in the order they appear in the admin. */
const SLOTS: {
  placement: Placement
  title: string
  hint: string
  max: number
}[] = [
  {
    placement: "homeFeatured",
    title: "Signature dish",
    hint: "The one dish with a big photo in the home page Signature row.",
    max: 1,
  },
  {
    placement: "homeFloor",
    title: "Homepage featured",
    hint: "Listed beside this floor as it fills in on the home page building drawing.",
    max: 3,
  },
  {
    placement: "pageFeatured",
    title: "Featured dishes",
    hint: "The Featured dishes block on this restaurant's own page.",
    max: 5,
  },
]

/**
 * One page for everything featured: a column per restaurant with its signature dish,
 * homepage featured dishes, page featured dishes and daily specials.
 */
export function FeaturedAdmin() {
  return (
    <>
      <PageHeader
        title="Featured"
        description="Pick which dishes are featured across the site, and set each restaurant's daily specials. Dishes come from the restaurant's menu; changes go live straight away."
      />
      <div className="grid gap-6 xl:grid-cols-3">
        {RESTAURANTS.map((r) => (
          <RestaurantColumn key={r.id} restaurant={r.id} name={r.name} />
        ))}
      </div>
    </>
  )
}

function RestaurantColumn({ restaurant, name }: { restaurant: Restaurant; name: string }) {
  const sections = useQuery(api.menus.getForAdmin, { menu: restaurant })
  const items = useMemo(() => sections?.flatMap((s) => s.items) ?? [], [sections])

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">{name}</h2>
        <a
          href={restaurant === "tetto" ? "/tetto" : `/${restaurant}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-ink-soft hover:text-sienna"
        >
          View page <i className="ph ph-arrow-square-out" />
        </a>
      </div>
      {sections === undefined ? (
        <Loading />
      ) : (
        SLOTS.map((slot) => (
          <SlotCard key={slot.placement} slot={slot} items={items} restaurant={name} />
        ))
      )}
      <SpecialsCard restaurant={restaurant} compact />
    </section>
  )
}

function SlotCard({
  slot,
  items,
  restaurant,
}: {
  slot: (typeof SLOTS)[number]
  items: Item[]
  restaurant: string
}) {
  const setPlacement = useMutation(api.menus.setPlacement)
  const [picking, setPicking] = useState(false)
  const [error, setError] = useState("")
  const picked = items.filter((item) => item.placements?.includes(slot.placement))
  const empty = Math.max(0, slot.max - picked.length)

  const set = async (id: Item["_id"], on: boolean) => {
    setError("")
    try {
      await setPlacement({ id, placement: slot.placement, on })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Card>
      <div className="border-b border-ink/10 px-4 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold">{slot.title}</span>
          <span className="text-xs text-ink-soft">
            {picked.length} / {slot.max}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-ink-soft">{slot.hint}</p>
      </div>
      <ul className="divide-y divide-ink/5">
        {picked.map((item) => (
          <li key={item._id} className="flex items-center gap-3 px-4 py-2.5">
            <Thumb src={item.image} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{item.name}</div>
              {(item.hidden || !item.available) && (
                <div className="text-xs text-amber-700">
                  {item.hidden ? "Hidden on the menu, so it won't show" : "Marked unavailable"}
                </div>
              )}
            </div>
            <IconButton
              icon="ph-x"
              label={`Remove ${item.name}`}
              onClick={() => set(item._id, false)}
            />
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <li key={`empty-${i}`}>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink-soft hover:bg-ink/5 hover:text-ink"
            >
              <span className="grid h-10 w-12 shrink-0 place-items-center rounded-md border border-dashed border-ink/20">
                <i className="ph ph-plus" />
              </span>
              Pick a dish
            </button>
          </li>
        ))}
        {slot.max === 1 && picked.length === 1 && (
          <li>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="w-full px-4 py-2 text-left text-xs text-ink-soft hover:bg-ink/5 hover:text-ink"
            >
              Change dish
            </button>
          </li>
        )}
      </ul>
      <div className="px-4 empty:hidden">
        <ErrorText message={error} />
      </div>
      {picking && (
        <PickDish
          title={`${slot.title} · ${restaurant}`}
          items={items.filter((item) => !item.placements?.includes(slot.placement))}
          onPick={async (id) => {
            await set(id, true)
            setPicking(false)
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </Card>
  )
}

function PickDish({
  title,
  items,
  onPick,
  onClose,
}: {
  title: string
  items: Item[]
  onPick: (id: Item["_id"]) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()
  const shown = items.filter(
    (item) => !q || item.name.toLowerCase().includes(q) || item.desc?.toLowerCase().includes(q),
  )

  return (
    <Modal title={title} onClose={onClose}>
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search the menu"
        autoFocus
      />
      {shown.length === 0 ? (
        <p className="text-sm text-ink-soft">No dishes match.</p>
      ) : (
        <ul className="-mx-2 max-h-[55vh] overflow-y-auto">
          {shown.map((item) => (
            <li key={item._id}>
              <button
                type="button"
                onClick={() => onPick(item._id)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-ink/5"
              >
                <Thumb src={item.image} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{item.name}</span>
                  {item.desc && (
                    <span className="block truncate text-xs text-ink-soft">{item.desc}</span>
                  )}
                </span>
                {!item.image && <span className="text-xs text-amber-700">No photo</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

function Thumb({ src }: { src: string | null }) {
  return src ? (
    <img src={src} alt="" className="h-10 w-12 shrink-0 rounded-md object-cover" />
  ) : (
    <span
      className="grid h-10 w-12 shrink-0 place-items-center rounded-md bg-amber-50"
      title="No photo"
    >
      <i className="ph ph-image text-amber-600" />
    </span>
  )
}

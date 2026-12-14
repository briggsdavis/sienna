import { ConvexError, v } from "convex/values"
import type { Doc } from "./_generated/dataModel"
import { mutation, query, type QueryCtx } from "./_generated/server"
import { requireAdmin, resolveImage, swapOrder } from "./lib"
import { menuKey, placement, priceOption, restaurant } from "./schema"

async function loadMenu(ctx: QueryCtx, menu: Doc<"menuSections">["menu"], includeHidden: boolean) {
  const sections = await ctx.db
    .query("menuSections")
    .withIndex("by_menu_and_order", (q) => q.eq("menu", menu))
    .take(100)

  return await Promise.all(
    sections.map(async (section) => {
      const items = await ctx.db
        .query("menuItems")
        .withIndex("by_section_and_order", (q) => q.eq("sectionId", section._id))
        .take(300)
      const visible = includeHidden ? items : items.filter((item) => !item.hidden)
      return {
        ...section,
        image: await resolveImage(ctx, section),
        image2: await resolveImage(ctx, { imageId: section.image2Id, imageUrl: section.image2Url }),
        items: await Promise.all(
          visible.map(async (item) => ({ ...item, image: await resolveImage(ctx, item) })),
        ),
      }
    }),
  )
}

export const get = query({
  args: { menu: menuKey },
  handler: async (ctx, args) => loadMenu(ctx, args.menu, false),
})

export const getForAdmin = query({
  args: { menu: menuKey },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    return await loadMenu(ctx, args.menu, true)
  },
})

const sectionFields = {
  title: v.string(),
  subtitle: v.optional(v.string()),
  imageId: v.optional(v.id("_storage")),
  imageUrl: v.optional(v.string()),
  image2Id: v.optional(v.id("_storage")),
  image2Url: v.optional(v.string()),
}

export const createSection = mutation({
  args: { menu: menuKey, ...sectionFields },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const last = await ctx.db
      .query("menuSections")
      .withIndex("by_menu_and_order", (q) => q.eq("menu", args.menu))
      .order("desc")
      .first()
    return await ctx.db.insert("menuSections", { ...args, order: (last?.order ?? 0) + 1 })
  },
})

export const updateSection = mutation({
  args: { id: v.id("menuSections"), ...sectionFields },
  handler: async (ctx, { id, ...fields }) => {
    await requireAdmin(ctx)
    await ctx.db.patch("menuSections", id, fields)
    return null
  },
})

export const deleteSection = mutation({
  args: { id: v.id("menuSections") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const items = await ctx.db
      .query("menuItems")
      .withIndex("by_section_and_order", (q) => q.eq("sectionId", args.id))
      .take(1000)
    for (const item of items) await ctx.db.delete("menuItems", item._id)
    await ctx.db.delete("menuSections", args.id)
    return null
  },
})

export const moveSection = mutation({
  args: { id: v.id("menuSections"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const section = await ctx.db.get("menuSections", args.id)
    if (!section) throw new ConvexError("Section not found")
    const neighbor = await ctx.db
      .query("menuSections")
      .withIndex("by_menu_and_order", (q) =>
        args.direction === "up"
          ? q.eq("menu", section.menu).lt("order", section.order)
          : q.eq("menu", section.menu).gt("order", section.order),
      )
      .order(args.direction === "up" ? "desc" : "asc")
      .first()
    await swapOrder(ctx, "menuSections", section, neighbor)
    return null
  },
})

const itemFields = {
  name: v.string(),
  desc: v.optional(v.string()),
  price: v.optional(v.string()),
  flag: v.optional(v.string()),
  options: v.optional(v.array(priceOption)),
  note: v.optional(v.string()),
  serves: v.optional(v.string()),
  kitchen: v.optional(v.union(v.literal("emporio"), v.literal("mezzo"))),
  stickers: v.optional(v.array(v.string())),
  available: v.boolean(),
  hidden: v.boolean(),
  imageId: v.optional(v.id("_storage")),
  imageUrl: v.optional(v.string()),
}

export const createItem = mutation({
  args: { sectionId: v.id("menuSections"), ...itemFields },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const section = await ctx.db.get("menuSections", args.sectionId)
    if (!section) throw new ConvexError("Section not found")
    const last = await ctx.db
      .query("menuItems")
      .withIndex("by_section_and_order", (q) => q.eq("sectionId", args.sectionId))
      .order("desc")
      .first()
    return await ctx.db.insert("menuItems", {
      ...args,
      menu: section.menu,
      order: (last?.order ?? 0) + 1,
    })
  },
})

export const updateItem = mutation({
  args: { id: v.id("menuItems"), sectionId: v.id("menuSections"), ...itemFields },
  handler: async (ctx, { id, ...fields }) => {
    await requireAdmin(ctx)
    const item = await ctx.db.get("menuItems", id)
    if (!item) throw new ConvexError("Item not found")
    let order = item.order
    if (fields.sectionId !== item.sectionId) {
      const last = await ctx.db
        .query("menuItems")
        .withIndex("by_section_and_order", (q) => q.eq("sectionId", fields.sectionId))
        .order("desc")
        .first()
      order = (last?.order ?? 0) + 1
    }
    await ctx.db.patch("menuItems", id, { ...fields, order })
    return null
  },
})

export const setItemFlags = mutation({
  args: {
    id: v.id("menuItems"),
    available: v.optional(v.boolean()),
    hidden: v.optional(v.boolean()),
  },
  handler: async (ctx, { id, ...flags }) => {
    await requireAdmin(ctx)
    await ctx.db.patch("menuItems", id, flags)
    return null
  },
})

export const deleteItem = mutation({
  args: { id: v.id("menuItems") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    await ctx.db.delete("menuItems", args.id)
    return null
  },
})

export const moveItem = mutation({
  args: { id: v.id("menuItems"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const item = await ctx.db.get("menuItems", args.id)
    if (!item) throw new ConvexError("Item not found")
    const neighbor = await ctx.db
      .query("menuItems")
      .withIndex("by_section_and_order", (q) =>
        args.direction === "up"
          ? q.eq("sectionId", item.sectionId).lt("order", item.order)
          : q.eq("sectionId", item.sectionId).gt("order", item.order),
      )
      .order(args.direction === "up" ? "desc" : "asc")
      .first()
    await swapOrder(ctx, "menuItems", item, neighbor)
    return null
  },
})

/** How many dishes each placement holds per restaurant. */
const PLACEMENT_LIMITS = { homeFeatured: 1, homeFloor: 3, pageFeatured: 5 } as const
const PLACEMENT_NAMES = {
  homeFeatured: "the home page featured dish",
  homeFloor: "the home page restaurant section",
  pageFeatured: "the restaurant page featured dishes",
} as const

/**
 * Turn a placement on or off for one item. The home page featured dish is one per
 * restaurant, so picking a new one replaces the old; the others have a limit.
 */
export const setPlacement = mutation({
  args: { id: v.id("menuItems"), placement, on: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const item = await ctx.db.get("menuItems", args.id)
    if (!item) throw new ConvexError("Item not found")
    if (item.menu === "catering") throw new ConvexError("Catering items can't be featured")
    if (args.placement === "pageFeatured" && item.menu !== "mezzo") {
      throw new ConvexError("Only Mezzo's page has a featured dishes block")
    }
    const current = item.placements ?? []
    if (!args.on) {
      await ctx.db.patch("menuItems", item._id, {
        placements: current.filter((p) => p !== args.placement),
      })
      return null
    }
    if (current.includes(args.placement)) return null
    const others = (
      await ctx.db
        .query("menuItems")
        .withIndex("by_menu", (q) => q.eq("menu", item.menu))
        .take(1000)
    ).filter((other) => other._id !== item._id && other.placements?.includes(args.placement))
    const limit = PLACEMENT_LIMITS[args.placement]
    if (limit === 1) {
      for (const other of others) {
        await ctx.db.patch("menuItems", other._id, {
          placements: other.placements?.filter((p) => p !== args.placement),
        })
      }
    } else if (others.length >= limit) {
      throw new ConvexError(
        `${PLACEMENT_NAMES[args.placement]} already has ${limit} dishes. Take one off first.`,
      )
    }
    await ctx.db.patch("menuItems", item._id, { placements: [...current, args.placement] })
    return null
  },
})

/** The dishes picked for each placement on one restaurant's menu, in menu order. */
export const featured = query({
  args: { restaurant },
  handler: async (ctx, args) => {
    const sections = await loadMenu(ctx, args.restaurant, false)
    const items = sections.flatMap((section) => section.items)
    const pick = (p: "homeFeatured" | "homeFloor" | "pageFeatured") =>
      items
        .filter((item) => item.placements?.includes(p))
        .map((item) => ({
          _id: item._id,
          name: item.name,
          desc: item.desc,
          price: item.price,
          image: item.image,
        }))
    return {
      homeFeatured: pick("homeFeatured")[0] ?? null,
      homeFloor: pick("homeFloor"),
      pageFeatured: pick("pageFeatured"),
    }
  },
})

import { v } from "convex/values"
import { query } from "./_generated/server"

export const forPath = query({
  args: { path: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("seo")
      .withIndex("by_path", (q) => q.eq("path", args.path))
      .unique()
  },
})

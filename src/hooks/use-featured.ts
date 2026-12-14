import { useQuery } from "convex/react"
import type { FloorId } from "@/lib/site"
import { api } from "../../convex/_generated/api"

/** The dishes an admin picked from a restaurant's menu for its featured spots. */
export function useFeatured(restaurant: FloorId) {
  return useQuery(api.menus.featured, { restaurant })
}

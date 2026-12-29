import { Constants, type Enums } from "@/lib/types/database.types"

export type ProspectView = "table" | "board"

const NOT_FILTERS = new Set(["saved", "duplicates", "sort", "view"])

/** What the address says about the Prospects list: stage, layout, and whether anything is filtered. */
export function readProspectView(params: URLSearchParams) {
  const status = params.get("status") as Enums<"pipeline_status"> | null
  return {
    status: status && Constants.public.Enums.pipeline_status.includes(status) ? status : null,
    view: (params.get("view") === "board" ? "board" : "table") as ProspectView,
    hasAnyFilter: [...params].some(([key, value]) => !NOT_FILTERS.has(key) && value !== ""),
  }
}

/** The Prospects address with nothing chosen, keeping the layout and the order. */
export function clearedHref(params: URLSearchParams) {
  const next = new URLSearchParams([...params].filter(([key, value]) => value !== "" && (key === "view" || key === "sort")))
  const query = next.toString()
  return query ? `/prospects?${query}` : "/prospects"
}

/** The Prospects address with one setting changed (or removed, for null) and every other filter kept. */
export function prospectHref(params: URLSearchParams, name: string, value: string | null) {
  const next = new URLSearchParams([...params].filter(([key, current]) => current !== "" && key !== name))
  // The "Saved 3 businesses" note belongs to the visit that saved them.
  next.delete("saved")
  next.delete("duplicates")
  if (value) next.set(name, value)
  const query = next.toString()
  return query ? `/prospects?${query}` : "/prospects"
}

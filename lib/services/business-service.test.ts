import type { SupabaseClient } from "@supabase/supabase-js"
import { describe, expect, it, vi } from "vitest"

import type { Database } from "@/lib/types/database.types"

vi.mock("./activity-service", () => ({ logActivity: vi.fn().mockRejectedValue(new Error("activities unavailable")) }))
vi.mock("./deduplication-service", async (original) => ({
  ...(await original<typeof import("./deduplication-service")>()),
  findDuplicate: vi.fn().mockResolvedValue(null),
}))

import { createBusiness, matchesSearch } from "./business-service"

describe("createBusiness", () => {
  const supabase = (result: { data: unknown; error: { message: string } | null }) =>
    ({
      from: () => ({ insert: () => ({ select: () => ({ single: async () => result }) }) }),
    }) as unknown as SupabaseClient<Database>
  const input = { name: "Acme Gym", source: "manual" }

  it("still reports a saved business when only its activity entry fails", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {})
    const result = await createBusiness(supabase({ data: { id: "b1", name: "Acme Gym" }, error: null }), input, "u1")
    expect(result.business.id).toBe("b1")
    expect(quiet).toHaveBeenCalledOnce()
    quiet.mockRestore()
  })

  it("fails when the business itself wasn't saved", async () => {
    await expect(createBusiness(supabase({ data: null, error: { message: "nope" } }), input, "u1")).rejects.toThrow("nope")
  })
})

describe("matchesSearch", () => {
  const business = {
    name: "Acme Gym",
    industry: "Fitness",
    location: "Avondale",
    city: "Harare",
    country: "Zimbabwe",
  }

  it("matches on name, industry, city, country, or location, case-insensitively", () => {
    expect(matchesSearch(business, "acme")).toBe(true)
    expect(matchesSearch(business, "FITNESS")).toBe(true)
    expect(matchesSearch(business, "harare")).toBe(true)
    expect(matchesSearch(business, "zimbabwe")).toBe(true)
    expect(matchesSearch(business, "avondale")).toBe(true)
  })

  it("returns false when nothing matches", () => {
    expect(matchesSearch(business, "dentist")).toBe(false)
  })

  it("treats an empty or whitespace-only search as matching everything", () => {
    expect(matchesSearch(business, "")).toBe(true)
    expect(matchesSearch(business, "   ")).toBe(true)
  })

  it("doesn't throw when industry/location/city/country are null", () => {
    const sparse = { name: "Unnamed Co", industry: null, location: null, city: null, country: null }
    expect(matchesSearch(sparse, "unnamed")).toBe(true)
    expect(matchesSearch(sparse, "anything else")).toBe(false)
  })
})

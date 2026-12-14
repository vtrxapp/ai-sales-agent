import { describe, expect, it } from "vitest"

import { matchesSearch } from "./business-service"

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

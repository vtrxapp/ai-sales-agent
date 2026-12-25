import { describe, expect, it } from "vitest"

import { displayName, usernameSchema } from "./profile"

describe("displayName", () => {
  it("prefers the username", () => {
    expect(displayName("Nhamo", "someone@example.com")).toBe("Nhamo")
  })

  it("falls back to the email name, never the full address", () => {
    expect(displayName(null, "someone@example.com")).toBe("someone")
    expect(displayName("   ", "someone@example.com")).toBe("someone")
    expect(displayName(null, null)).toBe("Account")
  })
})

describe("usernameSchema", () => {
  it("accepts normal names and trims them", () => {
    expect(usernameSchema.parse("  Zviko Team ")).toBe("Zviko Team")
    expect(usernameSchema.safeParse("tinashe_m.2").success).toBe(true)
  })

  it("rejects too short, too long or odd characters", () => {
    expect(usernameSchema.safeParse("a").success).toBe(false)
    expect(usernameSchema.safeParse("x".repeat(41)).success).toBe(false)
    expect(usernameSchema.safeParse("<script>").success).toBe(false)
  })
})

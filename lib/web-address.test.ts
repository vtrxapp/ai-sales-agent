import { describe, expect, it } from "vitest"

import { seenWhere, webHost } from "./web-address"

describe("web addresses", () => {
  it("only accepts real web addresses", () => {
    expect(webHost("https://www.example.com/a")).toBe("example.com")
    for (const bad of [null, "", "example", "javascript:alert(1)", "data:text/html,x"]) expect(webHost(bad)).toBeNull()
  })
  it("says 'their website' only when it is", () => {
    expect(seenWhere("https://www.example.com/contact", "http://example.com")?.place).toBe("their website")
    expect(seenWhere("https://social.example.org/page", "https://example.com")?.place).toBe("social.example.org")
    expect(seenWhere("https://example.com", null)?.place).toBe("example.com")
    // Without its slashes a browser would open this inside the app.
    expect(seenWhere("https:example.org", null)?.href).toBe("https://example.org/")
    expect(seenWhere("not a link", "https://example.com")).toBeNull()
  })
})

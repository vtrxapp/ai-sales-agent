import { describe, expect, it } from "vitest"

import { config } from "@/proxy"

const matches = (path: string) => new RegExp(`^${config.matcher[0]}$`).test(path)

describe("proxy matcher", () => {
  it("lets phones read the app manifest and icons without signing in", () => {
    expect(matches("/manifest.webmanifest")).toBe(false)
    expect(matches("/apple-icon.png")).toBe(false)
  })
  it("leaves the offline page and its service worker open", () => {
    expect(matches("/sw.js")).toBe(false)
    expect(matches("/offline.html")).toBe(false)
  })
  it("still guards the app's pages", () => {
    for (const path of ["/", "/overview", "/prospects/123", "/api/notifications", "/manifest.webmanifest/x", "/sw.js/x", "/offline.html/x"]) {
      expect(matches(path)).toBe(true)
    }
  })
})

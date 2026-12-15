import { describe, expect, it } from "vitest"

import { parseThemeChoice, resolveTheme } from "./theme"

describe("theme", () => {
  it("follows the device when the choice is system", () => {
    expect(resolveTheme("system", true)).toBe("dark")
    expect(resolveTheme("system", false)).toBe("light")
  })

  it("an explicit choice wins over the device", () => {
    expect(resolveTheme("light", true)).toBe("light")
    expect(resolveTheme("dark", false)).toBe("dark")
  })

  it("treats anything unknown as system", () => {
    expect(parseThemeChoice(null)).toBe("system")
    expect(parseThemeChoice("purple")).toBe("system")
    expect(parseThemeChoice("dark")).toBe("dark")
  })
})

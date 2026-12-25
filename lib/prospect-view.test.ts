import { describe, expect, it } from "vitest"

import { prospectHref, readProspectView } from "./prospect-view"

const params = (query: string) => new URLSearchParams(query)

describe("readProspectView", () => {
  it("reads the stage and layout", () => {
    expect(readProspectView(params("status=WON&view=board"))).toEqual({ status: "WON", view: "board", hasAnyFilter: true })
  })

  it("ignores an unknown stage", () => {
    expect(readProspectView(params("status=NOPE")).status).toBeNull()
  })

  it("doesn't count layout, sorting, empty fields or the saved note as filters", () => {
    expect(readProspectView(params("view=board&sort=name&saved=2&duplicates=1&q=")).hasAnyFilter).toBe(false)
  })
})

describe("prospectHref", () => {
  it("changes one setting and keeps the other filters", () => {
    expect(prospectHref(params("q=gym&status=NEW&view=board"), "status", "WON")).toBe("/prospects?q=gym&view=board&status=WON")
  })

  it("removes a setting, empty fields and the saved note", () => {
    expect(prospectHref(params("status=NEW&saved=2&duplicates=1&industry="), "status", null)).toBe("/prospects")
  })
})

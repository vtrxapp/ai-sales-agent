import { describe, expect, it } from "vitest"

import { harareDate, harareDateTime, harareDayName, harareTime, harareWhen } from "./dates"

describe("Harare dates", () => {
  it("shows Harare time, two hours ahead of UTC", () => {
    expect(harareDateTime("2026-12-16T06:05:00Z")).toBe("16 Dec 2026, 8:05 AM")
    expect(harareTime("2026-12-16T06:00:00Z")).toBe("8 AM")
    expect(harareTime("2026-12-16T10:30:00Z")).toBe("12:30 PM")
  })

  it("moves to the next day after 10 PM UTC", () => {
    expect(harareDate("2026-12-31T22:30:00Z")).toBe("1 Jan 2027")
    expect(harareDateTime("2026-12-31T22:30:00Z")).toBe("1 Jan 2027, 12:30 AM")
  })

  it("keeps a date without a time on its own day", () => {
    expect(harareDate("2026-09-01")).toBe("1 Sep 2026")
  })

  it("names today and yesterday by the Harare calendar", () => {
    const now = new Date("2026-12-16T22:30:00Z") // 17 Dec in Harare
    expect(harareDayName("2026-12-16T22:05:00Z", now)).toBe("Today")
    expect(harareDayName("2026-12-16T12:00:00Z", now)).toBe("Yesterday")
    expect(harareDayName("2026-12-14T12:00:00Z", now)).toBe("14 Dec 2026")
  })

  it("is empty for a missing or broken date", () => {
    expect(harareDateTime(null)).toBe("")
    expect(harareDate("not a date")).toBe("")
  })

  it("says when in one phrase", () => {
    const now = new Date("2026-12-28T10:00:00Z")
    expect(harareWhen("2026-12-28T06:05:00Z", now)).toBe("Today, 8:05 AM")
    expect(harareWhen("2026-12-27T06:00:00Z", now)).toBe("Yesterday, 8 AM")
    expect(harareWhen("2026-12-16T06:05:00Z", now)).toBe("16 Dec 2026, 8:05 AM")
    expect(harareWhen(null, now)).toBe("")
  })
})

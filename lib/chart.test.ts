import { describe, expect, it } from "vitest"

import { axis, labelledIndexes, linePath, rateOf, weekLong, weekShort } from "@/lib/chart"

describe("axis", () => {
  it("always reaches the highest value, in at most four whole steps", () => {
    for (const max of [0, 1, 4, 7, 15, 99, 2950, 405478]) {
      const { top, ticks } = axis(max)
      expect(top).toBeGreaterThanOrEqual(max)
      expect(ticks[0]).toBe(0)
      expect(ticks.at(-1)).toBe(top)
      expect(ticks.every(Number.isInteger)).toBe(true)
      expect(ticks.length).toBeLessThanOrEqual(5)
    }
  })
})

describe("linePath", () => {
  it("never bends past the values it joins", () => {
    const points: [number, number][] = [[0, 10], [10, 10], [20, 0], [30, 40], [40, 5]]
    linePath(points)
      .split("C")
      .slice(1)
      .forEach((curve, i) => {
        const [low, high] = [points[i][1], points[i + 1][1]].sort((a, b) => a - b)
        for (const pair of curve.split(" ")) {
          const y = Number(pair.split(",")[1])
          expect(y).toBeGreaterThanOrEqual(low)
          expect(y).toBeLessThanOrEqual(high)
        }
      })
  })
})

describe("labelledIndexes", () => {
  it("names every week when they fit, and always the latest", () => {
    expect([...labelledIndexes(5, 400)]).toHaveLength(5)
    const many = labelledIndexes(104, 260)
    expect(many.has(103)).toBe(true)
    expect(many.size).toBeLessThanOrEqual(6)
  })
})

describe("weeks", () => {
  it("are written the way dates are everywhere else", () => {
    expect(weekShort("2026-12-21")).toBe("21 Dec")
    expect(weekLong("2026-12-21")).toBe("21 Dec 2026")
  })
})

describe("rateOf", () => {
  it("always says what a rate is out of", () => {
    expect(rateOf(3, 25)).toEqual({ value: "12%", of: "3 of 25" })
    expect(rateOf(0, 5)).toEqual({ value: "0%", of: "0 of 5" })
  })
  it("gives no rate when there is nothing to divide by, or when it would pass 100%", () => {
    expect(rateOf(0, 0)).toBeNull()
    expect(rateOf(3, 2)?.value).toBe("3")
  })
})

import { expect, it, vi } from "vitest"

import { fetchAllRows } from "./fetch-all"

const table = (total: number, cap: number) =>
  vi.fn(async (from: number, to: number) => ({
    data: Array.from({ length: total }, (_, i) => i).slice(from, Math.min(to + 1, from + cap)),
    error: null,
    count: total,
  }))

it("keeps asking until it has every row, even when the server gives fewer than asked", async () => {
  const page = table(25, 4)
  expect(await fetchAllRows("rows", page, 10)).toEqual(Array.from({ length: 25 }, (_, i) => i))
})
it("asks once when one answer holds everything", async () => {
  const page = table(3, 1000)
  expect(await fetchAllRows("rows", page)).toHaveLength(3)
  expect(page).toHaveBeenCalledTimes(1)
})
it("says what failed instead of returning part of it", async () => {
  await expect(fetchAllRows("drafts", async () => ({ data: null, error: { message: "down" }, count: null }))).rejects.toThrow(
    "Failed to load drafts: down"
  )
})

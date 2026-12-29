import type { SupabaseClient } from "@supabase/supabase-js"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import type { Database } from "@/lib/types/database.types"

vi.mock("server-only", () => ({}))
const { updateBusinessStatus } = await import("./business-service")

type Answer = { error: { code: string; message: string } | null } | "throw"
const down: Answer = { error: { code: "57014", message: "timeout" } }

function fakeSupabase(answers: Answer[]) {
  const business = { id: "b1", name: "Baobab Yoga", pipeline_status: "NEW" }
  const lines: Record<string, unknown>[] = []
  const chain = (row: () => unknown) => {
    const link = { eq: () => link, select: () => link, single: async () => ({ data: row(), error: null }) }
    return link
  }
  const supabase = {
    from: (table: string) =>
      table === "activities"
        ? {
            insert: async (row: Record<string, unknown>) => {
              lines.push(row)
              const answer = answers.shift() ?? { error: null }
              if (answer === "throw") throw new Error("fetch failed")
              return answer
            },
          }
        : {
            select: () => chain(() => ({ ...business })),
            update: (change: object) => chain(() => ({ ...Object.assign(business, change) })),
          },
  } as unknown as SupabaseClient<Database>
  return { supabase, business, lines }
}
const move = async (supabase: SupabaseClient<Database>) => {
  const result = updateBusinessStatus(supabase, "b1", "QUALIFIED", "u1")
  await vi.runAllTimersAsync()
  return result
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it("writes one history line when nothing goes wrong", async () => {
  const { supabase, lines } = fakeSupabase([])
  await move(supabase)
  expect(lines).toHaveLength(1)
  expect(lines[0]).toMatchObject({ activity_type: "STATUS_CHANGED", metadata: { from: "NEW", to: "QUALIFIED" } })
})
it("tries the history line again, as the same line", async () => {
  const { supabase, lines } = fakeSupabase([down, "throw"])
  expect((await move(supabase)).pipeline_status).toBe("QUALIFIED")
  expect(lines).toHaveLength(3)
  expect(new Set(lines.map((line) => line.id)).size).toBe(1)
})
it("takes 'already there' as written", async () => {
  const { supabase, lines } = fakeSupabase(["throw", { error: { code: "23505", message: "duplicate key" } }])
  await move(supabase)
  expect(lines).toHaveLength(2)
})
it("reports the stage as moved even if the line can never be written, without naming the business in the log", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const { supabase, business } = fakeSupabase([down, down, down])
  await expect(move(supabase)).resolves.toMatchObject({ pipeline_status: "QUALIFIED" })
  expect(business.pipeline_status).toBe("QUALIFIED")
  expect(log).toHaveBeenCalledTimes(1)
  expect(String(log.mock.calls[0])).not.toContain("Baobab")
})

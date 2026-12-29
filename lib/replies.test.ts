import { describe, expect, it } from "vitest"

import { activeReplyFilters, filterReplies, meaningOf, readReplyFilters, repliesHref, replyFacts, type ReplyRow } from "./replies"

const params = (query: string) => new URLSearchParams(query)
const row = (change: Partial<ReplyRow>): ReplyRow => ({
  id: "1",
  business: "Baobab Yoga",
  industry: "Yoga studio",
  stage: "REPLIED",
  leadScore: 86,
  channel: "EMAIL",
  status: "WAITING_FOR_US",
  unread: 0,
  at: null,
  text: "Hello",
  intent: "QUESTION",
  sentiment: "POSITIVE",
  analysis: "CLASSIFIED",
  next: null,
  ...change,
})

describe("the Replies address", () => {
  const rows = [
    row({ id: "a" }),
    row({ id: "b", status: "WAITING_FOR_THEM", channel: "WHATSAPP", intent: null, industry: null, stage: "WON" }),
  ]
  it.each([
    ["", ["a", "b"]],
    ["status=WAITING_FOR_US", ["a"]],
    ["channel=WHATSAPP", ["b"]],
    ["intent=QUESTION", ["a"]],
    ["industry=Yoga+studio", ["a"]],
    ["crm_stage=WON", ["b"]],
    ["status=NOPE&channel=FAX", ["a", "b"]],
    ["status=WAITING_FOR_US&crm_stage=WON", []],
  ])("%s", (query, ids) => {
    expect(filterReplies(rows, readReplyFilters(params(query))).map((r) => r.id)).toEqual(ids)
  })

  it("changes one filter and keeps the others", () => {
    expect(repliesHref(params("status=CLOSED&channel=EMAIL&intent="), { status: "WAITING_FOR_US" })).toBe(
      "/responses?channel=EMAIL&status=WAITING_FOR_US"
    )
    expect(repliesHref(params("channel=EMAIL"), { channel: null })).toBe("/responses")
  })

  it("lists only what the everyday switch doesn't already show", () => {
    expect(activeReplyFilters(readReplyFilters(params("status=WAITING_FOR_US")))).toEqual([])
    expect(activeReplyFilters(readReplyFilters(params("status=CLOSED&crm_stage=WON"))).map((chip) => chip.label)).toEqual([
      "Closed",
      "Stage: Won",
    ])
  })
})

it("says what a message means, or why that isn't known", () => {
  expect(meaningOf(row({}))?.label).toBe("Question")
  expect(meaningOf(row({ intent: null, analysis: "PENDING" }))?.label).toBe("Not analysed yet")
  expect(meaningOf(row({ intent: null, analysis: "FAILED" }))?.label).toBe("Analysis failed")
  expect(meaningOf(row({ text: null }))).toBeNull()
  expect(replyFacts(row({}))).toBe("Email. Lead score 86. Positive tone")
  expect(replyFacts(row({ leadScore: 0, sentiment: null }))).toBe("Email. Lead score 0")
})

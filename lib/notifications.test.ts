import { describe, expect, it } from "vitest"

import { activityHref, buildNotifications, countUnseen, snippet, type ActivityRow, type ReplyRow } from "./notifications"

const reply = (over: Partial<ReplyRow> = {}): ReplyRow => ({
  id: "m1",
  conversation_id: "c1",
  business_id: "b1",
  sender_identifier: "owner@gym.co.zw",
  message_body: "Hi,\n\nyes we are interested",
  received_at: "2026-12-14T10:00:00Z",
  businesses: { name: "Iron Gym" },
  ...over,
})

const activity = (over: Partial<ActivityRow> = {}): ActivityRow => ({
  id: "a1",
  entity_type: "business",
  entity_id: "b2",
  campaign_id: null,
  description: "Lead scored 82",
  created_at: "2026-12-14T09:00:00Z",
  ...over,
})

describe("buildNotifications", () => {
  it("merges replies and activity newest first", () => {
    const items = buildNotifications(
      [reply({ received_at: "2026-12-14T08:00:00Z" })],
      [activity({ created_at: "2026-12-14T09:00:00Z" })]
    )
    expect(items.map((i) => i.kind)).toEqual(["activity", "reply"])
  })

  it("describes replies with the business name, a flat snippet and a conversation link", () => {
    const [item] = buildNotifications([reply()], [])
    expect(item.title).toBe("New reply from Iron Gym")
    expect(item.detail).toBe("Hi, yes we are interested")
    expect(item.href).toBe("/responses/c1")
  })

  it("falls back to the sender and the prospect page when unmatched", () => {
    const [item] = buildNotifications([reply({ businesses: null, conversation_id: null })], [])
    expect(item.title).toBe("New reply from owner@gym.co.zw")
    expect(item.href).toBe("/prospects/b1")
  })

  it("drops the activity row that duplicates an inbound reply", () => {
    const items = buildNotifications([reply()], [activity({ entity_type: "inbound_message" })])
    expect(items).toHaveLength(1)
  })

  it("respects the limit", () => {
    const many = Array.from({ length: 30 }, (_, i) => activity({ id: `a${i}` }))
    expect(buildNotifications([], many, 5)).toHaveLength(5)
  })
})

describe("activityHref", () => {
  it("links businesses and campaigns, and nothing otherwise", () => {
    expect(activityHref(activity())).toBe("/prospects/b2")
    expect(activityHref(activity({ entity_type: "campaign", entity_id: "k1" }))).toBe("/campaigns/k1")
    expect(activityHref(activity({ entity_type: "product", entity_id: "p1" }))).toBeNull()
  })
})

describe("countUnseen", () => {
  const items = buildNotifications([reply({ received_at: "2026-12-14T10:00:00Z" })], [activity({ created_at: "2026-12-14T09:00:00Z" })])
  it("counts everything when never opened", () => {
    expect(countUnseen(items, null)).toBe(2)
  })
  it("counts only items newer than the last look", () => {
    expect(countUnseen(items, "2026-12-14T09:30:00Z")).toBe(1)
    expect(countUnseen(items, "2026-12-14T11:00:00Z")).toBe(0)
  })
})

describe("snippet", () => {
  it("shortens long text with an ellipsis", () => {
    expect(snippet("a".repeat(200), 10)).toBe(`${"a".repeat(9)}…`)
  })
})

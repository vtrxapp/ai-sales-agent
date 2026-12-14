import { describe, expect, it } from "vitest"

import {
  fetchAllRows,
  summarizeCampaigns,
  summarizePipeline,
  summarizeSendAttempts,
  summarizeResponseRates,
  resolveDateRangeSince,
  rankCounts,
  rankPipelineStatusCounts,
  summarizeLeadsOverTime,
  summarizeLeadsByIndustry,
  summarizeOutreachActivity,
} from "./analytics-service"

describe("fetchAllRows", () => {
  it("returns all rows from a single page shorter than the page size", async () => {
    const result = await fetchAllRows(
      "widgets",
      async () => ({ data: [{ id: 1 }, { id: 2 }], error: null }),
      10
    )
    expect(result).toEqual([{ id: 1 }, { id: 2 }])
  })

  it("keeps requesting the next page until one comes back short, concatenating in order", async () => {
    const pages = [[{ id: 1 }, { id: 2 }], [{ id: 3 }, { id: 4 }], [{ id: 5 }]]
    const requestedRanges: { from: number; to: number }[] = []

    const result = await fetchAllRows(
      "widgets",
      async (from, to) => {
        requestedRanges.push({ from, to })
        return { data: pages[requestedRanges.length - 1], error: null }
      },
      2
    )

    expect(result).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }])
    expect(requestedRanges).toEqual([
      { from: 0, to: 1 },
      { from: 2, to: 3 },
      { from: 4, to: 5 },
    ])
  })

  it("issues one extra request when the row count is an exact multiple of the page size", async () => {
    // Without this, a table with exactly `pageSize` rows would look identical
    // to one with more - a short final page is what signals "no more rows".
    const pages = [[{ id: 1 }, { id: 2 }], []]
    let calls = 0

    const result = await fetchAllRows(
      "widgets",
      async () => {
        const page = pages[calls]
        calls += 1
        return { data: page, error: null }
      },
      2
    )

    expect(result).toEqual([{ id: 1 }, { id: 2 }])
    expect(calls).toBe(2)
  })

  it("throws a labeled error as soon as any page errors, without paging further", async () => {
    let calls = 0
    await expect(
      fetchAllRows(
        "widgets",
        async () => {
          calls += 1
          return { data: null, error: { message: "connection reset" } }
        },
        10
      )
    ).rejects.toThrow("Failed to load widgets: connection reset")
    expect(calls).toBe(1)
  })

  it("treats a null data page as empty rather than throwing", async () => {
    const result = await fetchAllRows("widgets", async () => ({ data: null, error: null }), 10)
    expect(result).toEqual([])
  })
})

describe("summarizeCampaigns", () => {
  it("returns all zeros for no campaigns", () => {
    const result = summarizeCampaigns([], 2)
    expect(result).toEqual({
      totalProducts: 2,
      totalCampaigns: 0,
      activeCampaigns: 0,
      campaignsByProduct: {},
    })
  })

  it("counts campaigns per product and active status", () => {
    const result = summarizeCampaigns(
      [
        { product_id: "a", status: "ACTIVE" },
        { product_id: "a", status: "DRAFT" },
        { product_id: "b", status: "ACTIVE" },
        { product_id: "b", status: "ARCHIVED" },
      ],
      2
    )

    expect(result.totalCampaigns).toBe(4)
    expect(result.activeCampaigns).toBe(2)
    expect(result.campaignsByProduct).toEqual({ a: 2, b: 2 })
  })

  it("does not count paused/completed/archived as active", () => {
    const result = summarizeCampaigns(
      [
        { product_id: "a", status: "PAUSED" },
        { product_id: "a", status: "COMPLETED" },
        { product_id: "a", status: "ARCHIVED" },
      ],
      1
    )

    expect(result.activeCampaigns).toBe(0)
  })
})

describe("summarizePipeline", () => {
  it("counts businesses per pipeline status", () => {
    const result = summarizePipeline([
      { pipeline_status: "NEW", classification: null },
      { pipeline_status: "NEW", classification: null },
      { pipeline_status: "WON", classification: "HIGH" },
    ])

    expect(result.totalProspects).toBe(3)
    expect(result.statusCounts.NEW).toBe(2)
    expect(result.statusCounts.WON).toBe(1)
    expect(result.statusCounts.LOST).toBe(0)
  })

  it("counts only businesses with a lead score as scored", () => {
    const result = summarizePipeline([
      { pipeline_status: "NEW", classification: "HIGH" },
      { pipeline_status: "NEW", classification: null },
    ])

    expect(result.scoredCount).toBe(1)
  })

  it("flags high-value prospects still in NEW status as uncontacted", () => {
    const result = summarizePipeline([
      { pipeline_status: "NEW", classification: "EXCEPTIONAL" },
      { pipeline_status: "NEW", classification: "HIGH" },
      { pipeline_status: "NEW", classification: "MEDIUM" },
      { pipeline_status: "CONTACTED", classification: "HIGH" },
    ])

    expect(result.highValueUncontactedCount).toBe(2)
  })
})

describe("summarizeSendAttempts", () => {
  it("returns null success rate and all-zero counts with no attempts", () => {
    const result = summarizeSendAttempts([], new Map())
    expect(result).toEqual({
      messagesSentByChannel: { WHATSAPP: 0, EMAIL: 0 },
      sendFailures: 0,
      sendSuccessRate: null,
      sentByIndustry: {},
    })
  })

  it("counts sent messages by channel and failures separately, ignoring PENDING", () => {
    const result = summarizeSendAttempts(
      [
        { status: "SENT", channel: "WHATSAPP", business_id: "biz-1" },
        { status: "SENT", channel: "WHATSAPP", business_id: "biz-1" },
        { status: "SENT", channel: "EMAIL", business_id: "biz-2" },
        { status: "FAILED", channel: "WHATSAPP", business_id: "biz-1" },
        { status: "PENDING", channel: "EMAIL", business_id: "biz-2" },
      ],
      new Map()
    )

    expect(result.messagesSentByChannel).toEqual({ WHATSAPP: 2, EMAIL: 1 })
    expect(result.sendFailures).toBe(1)
    // 3 sent / 4 completed (sent+failed) - the PENDING row doesn't count as completed.
    expect(result.sendSuccessRate).toBe(75)
  })

  it("groups sent messages by industry, falling back to Unknown when not on file", () => {
    const result = summarizeSendAttempts(
      [
        { status: "SENT", channel: "WHATSAPP", business_id: "biz-1" },
        { status: "SENT", channel: "EMAIL", business_id: "biz-2" },
        { status: "SENT", channel: "WHATSAPP", business_id: "biz-3" },
      ],
      new Map([
        ["biz-1", "Fitness"],
        ["biz-2", "Fitness"],
        ["biz-3", null],
      ])
    )

    expect(result.sentByIndustry).toEqual({ Fitness: 2, Unknown: 1 })
  })
})

describe("summarizeResponseRates", () => {
  it("returns null rates with no sends yet", () => {
    const result = summarizeResponseRates([], [])
    expect(result.responseRate).toBeNull()
    expect(result.uniqueContactedCount).toBe(0)
    expect(result.uniqueRespondedCount).toBe(0)
  })

  it("never counts a prospect's several replies as several responding leads", () => {
    const result = summarizeResponseRates(
      [
        { business_id: "biz-1", channel: "WHATSAPP" },
        { business_id: "biz-2", channel: "WHATSAPP" },
      ],
      [
        { business_id: "biz-1", channel: "WHATSAPP", intent: "QUESTION" },
        { business_id: "biz-1", channel: "WHATSAPP", intent: "INTERESTED" },
        { business_id: "biz-1", channel: "WHATSAPP", intent: "REQUEST_FOR_PRICING" },
      ]
    )

    // 3 messages from the same business -> still exactly 1 responding lead.
    expect(result.uniqueRespondedCount).toBe(1)
    expect(result.responseRate).toBe(50)
  })

  it("computes per-channel response rates independently", () => {
    const result = summarizeResponseRates(
      [
        { business_id: "biz-1", channel: "WHATSAPP" },
        { business_id: "biz-2", channel: "EMAIL" },
      ],
      [{ business_id: "biz-1", channel: "WHATSAPP", intent: "INTERESTED" }]
    )

    expect(result.whatsappResponseRate).toBe(100)
    expect(result.emailResponseRate).toBe(0)
  })

  it("computes intent-breakdown rates over classified responses, ignoring unclassified ones", () => {
    const result = summarizeResponseRates(
      [{ business_id: "biz-1", channel: "WHATSAPP" }],
      [
        { business_id: "biz-1", channel: "WHATSAPP", intent: "REQUEST_FOR_MEETING" },
        { business_id: "biz-1", channel: "WHATSAPP", intent: "OBJECTION" },
        { business_id: "biz-1", channel: "WHATSAPP", intent: null },
      ]
    )

    // 2 classified responses (the null-intent one is excluded from the denominator).
    expect(result.meetingRequestRate).toBe(50)
    expect(result.objectionRate).toBe(50)
  })

  it("counts an OPT_OUT-classified response toward the opt-out rate", () => {
    const result = summarizeResponseRates(
      [{ business_id: "biz-1", channel: "WHATSAPP" }],
      [{ business_id: "biz-1", channel: "WHATSAPP", intent: "OPT_OUT" }]
    )
    expect(result.optOutRate).toBe(100)
  })
})

describe("resolveDateRangeSince", () => {
  const now = new Date("2026-03-15T00:00:00.000Z")

  it("returns null for 'all' (no lower bound)", () => {
    expect(resolveDateRangeSince("all", now)).toBeNull()
  })

  it("subtracts the right number of days for 7d/30d/90d", () => {
    expect(resolveDateRangeSince("7d", now)?.toISOString()).toBe("2026-03-08T00:00:00.000Z")
    expect(resolveDateRangeSince("30d", now)?.toISOString()).toBe("2026-02-13T00:00:00.000Z")
    expect(resolveDateRangeSince("90d", now)?.toISOString()).toBe("2025-12-15T00:00:00.000Z")
  })
})

describe("rankCounts", () => {
  it("sorts descending and drops zero-count entries", () => {
    expect(
      rankCounts(
        new Map([
          ["a", 3],
          ["b", 0],
          ["c", 5],
        ])
      )
    ).toEqual([
      { label: "c", count: 5 },
      { label: "a", count: 3 },
    ])
  })

  it("folds everything past topN into Other", () => {
    const result = rankCounts(
      new Map([
        ["a", 5],
        ["b", 4],
        ["c", 3],
        ["d", 2],
      ]),
      { topN: 2 }
    )
    expect(result).toEqual([
      { label: "a", count: 5 },
      { label: "b", count: 4 },
      { label: "Other", count: 5 },
    ])
  })

  it("merges a real category named 'Other' into the fold instead of duplicating the label", () => {
    const result = rankCounts(
      new Map([
        ["a", 10],
        ["Other", 9],
        ["c", 8],
        ["d", 1],
      ]),
      { topN: 2 }
    )
    // "Other" ranks in the kept top-2, but there's still a folded remainder
    // (c + d) - it must be merged into the existing "Other" row, not appended
    // as a second, indistinguishable one.
    expect(result).toEqual([
      { label: "a", count: 10 },
      { label: "Other", count: 9 + 8 + 1 },
    ])
  })
})

describe("rankPipelineStatusCounts", () => {
  it("ranks only statuses with at least one prospect", () => {
    const result = rankPipelineStatusCounts({
      NEW: 10,
      QUALIFIED: 0,
      CONTACTED: 4,
      REPLIED: 0,
      MEETING: 1,
      PROPOSAL: 0,
      WON: 2,
      LOST: 0,
    })
    expect(result).toEqual([
      { label: "NEW", count: 10 },
      { label: "CONTACTED", count: 4 },
      { label: "WON", count: 2 },
      { label: "MEETING", count: 1 },
    ])
  })
})

describe("summarizeLeadsOverTime", () => {
  it("buckets by Monday-start week and fills in zero weeks", () => {
    const result = summarizeLeadsOverTime(
      [{ discovered_at: "2026-03-02T10:00:00Z" }, { discovered_at: "2026-03-04T10:00:00Z" }],
      new Date("2026-03-02T00:00:00Z"),
      new Date("2026-03-20T00:00:00Z")
    )
    // Weeks of Mar 2, Mar 9, Mar 16 - the middle week has no real leads, so it's a true 0.
    expect(result).toEqual([
      { weekStart: "2026-03-02", count: 2 },
      { weekStart: "2026-03-09", count: 0 },
      { weekStart: "2026-03-16", count: 0 },
    ])
  })
})

describe("summarizeLeadsByIndustry", () => {
  it("groups by industry, treating missing industry as Unspecified", () => {
    const result = summarizeLeadsByIndustry([
      { industry: "Gyms" },
      { industry: "Gyms" },
      { industry: null },
      { industry: "Dentists" },
    ])
    expect(result).toEqual([
      { label: "Gyms", count: 2 },
      { label: "Unspecified", count: 1 },
      { label: "Dentists", count: 1 },
    ])
  })
})

describe("summarizeOutreachActivity", () => {
  it("buckets sent and failed attempts into the same weekly points", () => {
    const result = summarizeOutreachActivity(
      [
        { attempted_at: "2026-03-02T10:00:00Z", status: "SENT" },
        { attempted_at: "2026-03-03T10:00:00Z", status: "FAILED" },
        { attempted_at: "2026-03-03T10:00:00Z", status: "PENDING" },
      ],
      new Date("2026-03-02T00:00:00Z"),
      new Date("2026-03-02T00:00:00Z")
    )
    expect(result).toEqual([{ weekStart: "2026-03-02", sent: 1, failed: 1 }])
  })
})

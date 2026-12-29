import { describe, expect, it } from "vitest"

import { needsYou } from "./needs-you"

const none = { replies: 0, toFix: 0, toApprove: 0, topNotContacted: 0, newThisWeek: 0 }

describe("needsYou", () => {
  it("is empty when nothing is waiting", () => {
    expect(needsYou(none)).toEqual([])
  })
  it("puts replies first, then drafts, top prospects and new ones", () => {
    const items = needsYou({ replies: 3, toFix: 2, toApprove: 1, topNotContacted: 1, newThisWeek: 4 })
    expect(items.map((item) => item.text)).toEqual([
      "3 businesses need your reply",
      "2 drafts need fixing",
      "1 message is waiting for your approval",
      "1 top prospect not contacted yet",
      "4 new prospects this week",
    ])
  })
  it("leaves out what is zero and gets the singular right", () => {
    expect(needsYou({ ...none, replies: 1 }).map((item) => item.text)).toEqual(["1 business needs your reply"])
  })
})

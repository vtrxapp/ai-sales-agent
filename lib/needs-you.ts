import { plural } from "@/lib/labels"

export type NeedsYouCounts = {
  /** Businesses whose last message is waiting for an answer. */
  replies: number
  /** Messages that failed their checks. */
  toFix: number
  /** Businesses with a checked first message nobody has approved yet. */
  toApprove: number
  /** Scored 75 or more and still New. */
  topNotContacted: number
  newThisWeek: number
}

export type NeedsYouItem = {
  id: keyof NeedsYouCounts
  text: string
  /** The button that opens the list. */
  action: string
  href: string
}

/**
 * What is waiting for a person, most important first. Every line is a real
 * count, and opens the list that was counted.
 */
export function needsYou(counts: NeedsYouCounts): NeedsYouItem[] {
  const one = (count: number, single: string, many: string) => `${count} ${count === 1 ? single : many}`
  const items: NeedsYouItem[] = [
    {
      id: "replies",
      text: one(counts.replies, "business needs your reply", "businesses need your reply"),
      action: "Open replies",
      href: "/responses?status=WAITING_FOR_US",
    },
    {
      id: "toFix",
      text: one(counts.toFix, "draft needs fixing", "drafts need fixing"),
      action: "Fix drafts",
      href: "/prospects?needs_review=on",
    },
    {
      id: "toApprove",
      text: one(counts.toApprove, "message is waiting for your approval", "messages are waiting for your approval"),
      action: "Read messages",
      href: "/prospects?awaiting_approval=on",
    },
    {
      id: "topNotContacted",
      text: `${plural(counts.topNotContacted, "top prospect")} not contacted yet`,
      action: "See top prospects",
      // 75 is where "high priority" starts (classifyScore).
      href: "/prospects?status=NEW&min_score=75&sort=score_desc",
    },
    {
      id: "newThisWeek",
      text: `${plural(counts.newThisWeek, "new prospect")} this week`,
      action: "See new prospects",
      href: "/prospects?sort=discovered_desc",
    },
  ]
  return items.filter((item) => counts[item.id] > 0)
}

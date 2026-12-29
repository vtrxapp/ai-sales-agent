import { describe, expect, it } from "vitest"

import { Constants } from "@/lib/types/database.types"
import {
  PIPELINE_STATUS_LABELS,
  LEAD_CLASSIFICATION_LABELS,
  COMPLEXITY_LABELS,
  OPPORTUNITY_TYPE_LABELS,
  PRIORITY_LABELS,
  STATUSES,
  humanize,
  plural,
  scoreWords,
  statusOf,
  leadClassificationLabel,
  pipelineStatusLabel,
} from "./labels"

describe("labels", () => {
  it("has a label for every pipeline status and lead classification", () => {
    for (const s of Constants.public.Enums.pipeline_status) expect(PIPELINE_STATUS_LABELS[s]).toBeTruthy()
    for (const c of Constants.public.Enums.lead_classification) expect(LEAD_CLASSIFICATION_LABELS[c]).toBeTruthy()
  })

  it("maps stored values to plain English", () => {
    expect(pipelineStatusLabel("QUALIFIED")).toBe("Good fit")
    expect(leadClassificationLabel("VERY_LOW")).toBe("Very low priority")
  })

  it("falls back safely for empty or unknown values", () => {
    expect(pipelineStatusLabel(null)).toBe("-")
    expect(pipelineStatusLabel("SOMETHING_NEW")).toBe("Something new")
    expect(humanize("READY_TO_SEND")).toBe("Ready to send")
  })

  it("gives every stored status its words and tone", () => {
    const enums = Constants.public.Enums
    const covered = [
      ["stage", enums.pipeline_status],
      ["draft", enums.outreach_draft_status],
      ["sendAttempt", enums.send_attempt_status],
      ["conversation", enums.conversation_status],
      ["intent", enums.response_intent],
      ["websiteCheck", enums.audit_status],
      ["opportunity", enums.opportunity_status],
      ["campaign", enums.campaign_status],
    ] as const
    for (const [kind, values] of covered) {
      expect(Object.keys(STATUSES[kind]).sort()).toEqual([...values].sort())
      for (const value of values) expect(statusOf(kind, value).label).not.toMatch(/[A-Z]{2}|_/)
    }
    for (const type of enums.opportunity_type) expect(OPPORTUNITY_TYPE_LABELS[type]).toBeTruthy()
    for (const priority of enums.opportunity_priority) expect(PRIORITY_LABELS[priority]).toBeTruthy()
    for (const complexity of enums.opportunity_complexity) expect(COMPLEXITY_LABELS[complexity]).toBeTruthy()
  })

  it("uses the agreed meanings", () => {
    expect(statusOf("conversation", "WAITING_FOR_US")).toEqual({ label: "Needs your reply", tone: "attention" })
    expect(statusOf("draft", "NEEDS_REVIEW")).toEqual({ label: "Needs fixing", tone: "attention" })
    expect(statusOf("intent", "OPT_OUT")).toEqual({ label: "Asked to stop", tone: "problem" })
    expect(statusOf("draft", "SOMETHING_NEW")).toEqual({ label: "Something new", tone: "neutral" })
  })

  it("writes scores and counts in words", () => {
    expect(scoreWords(82, "HIGH")).toBe("82, high priority")
    expect(plural(1, "business", "businesses")).toBe("1 business")
    expect(plural(0, "draft")).toBe("0 drafts")
  })
})

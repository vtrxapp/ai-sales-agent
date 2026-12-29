import { describe, expect, it } from "vitest"

import { messageProgress, nextStep, prospectLoopStep } from "./next-step"
import type { NextAction } from "@/lib/services/next-action-service"

const base = {
  businessId: "b1",
  stage: "QUALIFIED" as const,
  doNotContact: false,
  progress: "none" as const,
  opportunity: { id: "o1", title: "Online booking", priority: "HIGH" as const },
  conversationId: "c1",
}
const ACTIONS: NextAction[] = [
  "RESEARCH_BUSINESS",
  "AUDIT_WEBSITE",
  "SCORE_LEAD",
  "REVIEW_OPPORTUNITY",
  "ADD_CONTACT",
  "PREPARE_OUTREACH",
  "FOLLOW_UP",
  "RESPOND_TO_PROSPECT",
  "SCHEDULE_MEETING",
  "SEND_PROPOSAL",
  "NO_ACTION",
]

describe("nextStep", () => {
  it("offers one thing at most for every recommendation, in plain words", () => {
    for (const action of ACTIONS) {
      const step = nextStep({ ...base, action })
      expect([step.run, step.go, step.stage, step.quiet].filter(Boolean)).toHaveLength(1)
      expect(step.title + step.reason).not.toMatch(/[A-Z]{3,}|audit|qualif/)
    }
  })
  it("has no button for steps the app can't do", () => {
    for (const action of ["FOLLOW_UP", "SCHEDULE_MEETING", "SEND_PROPOSAL"] as const) {
      const step = nextStep({ ...base, action })
      expect(step.go ?? step.run).toBeUndefined()
      expect(step.stage).toBe(true)
    }
  })
  it("never points at writing or sending while Do Not Contact is on", () => {
    for (const action of ["PREPARE_OUTREACH", "RESPOND_TO_PROSPECT", "FOLLOW_UP"] as const) {
      const step = nextStep({ ...base, action, doNotContact: true })
      expect(step).toMatchObject({ quiet: true })
      expect(step.go).toBeUndefined()
    }
  })
  it("follows the message once it is written", () => {
    const button = (progress: "none" | "fix" | "approve" | "send" | "failed") =>
      nextStep({ ...base, action: "PREPARE_OUTREACH", progress }).go?.label
    expect(button("none")).toBe("Prepare message")
    expect(button("fix")).toBe("Fix message")
    expect(button("approve")).toBe("Read message")
    expect(button("send")).toBe("Open message")
  })
})

describe("messageProgress", () => {
  const draft = (id: string, over = {}) => ({
    id,
    variant: "RECOMMENDED" as const,
    generated_at: "2026-12-01T00:00:00Z",
    sales_strategy_id: "s1",
    status: "DRAFT" as const,
    validation_status: "PASSED" as const,
    ...over,
  })
  it("reads the newest writing only", () => {
    expect(messageProgress([])).toBe("none")
    expect(messageProgress([draft("1")])).toBe("approve")
    expect(messageProgress([draft("1", { status: "NEEDS_REVIEW", validation_status: "FAILED" })])).toBe("fix")
    expect(
      messageProgress([
        draft("1", { status: "NEEDS_REVIEW", validation_status: "FAILED" }),
        draft("2", { variant: "DIRECT" }),
      ])
    ).toBe("fix")
    expect(messageProgress([draft("1", { status: "CANCELLED" })])).toBe("none")
    expect(messageProgress([draft("1"), draft("2", { variant: "DIRECT", status: "READY_TO_SEND" })])).toBe("send")
    expect(
      messageProgress([
        draft("1", { status: "SENT" }),
        draft("2", { generated_at: "2026-12-02T00:00:00Z", sales_strategy_id: "s2" }),
      ])
    ).toBe("approve")
  })
})

describe("prospectLoopStep", () => {
  it("places a business in the job", () => {
    expect(prospectLoopStep("RESEARCH_BUSINESS", "NEW", "none")).toBe("study")
    expect(prospectLoopStep("PREPARE_OUTREACH", "QUALIFIED", "none")).toBe("write")
    expect(prospectLoopStep("PREPARE_OUTREACH", "QUALIFIED", "approve")).toBe("approve")
    expect(prospectLoopStep("PREPARE_OUTREACH", "QUALIFIED", "send")).toBe("send")
    expect(prospectLoopStep("RESPOND_TO_PROSPECT", "MEETING", "sent")).toBe("reply")
    expect(prospectLoopStep("NO_ACTION", "WON", "sent")).toBe("win")
  })
})

describe("a message on its way", () => {
  const draft = (status: "SENDING" | "SENT") => ({
    id: status,
    variant: "RECOMMENDED" as const,
    generated_at: "2026-01-01T00:00:00Z",
    sales_strategy_id: "s1",
    status,
    validation_status: "PASSED" as const,
  })
  it("isn't called sent, or offered the next stage, until it has gone", () => {
    expect(messageProgress([draft("SENDING")])).toBe("sending")
    expect(messageProgress([draft("SENT")])).toBe("sent")
    const step = nextStep({ ...base, action: "PREPARE_OUTREACH", progress: "sending" })
    expect(step.title).toBe("The message is being sent")
    expect(step.stage).toBeUndefined()
    expect(prospectLoopStep("PREPARE_OUTREACH", "QUALIFIED", "sending")).toBe("send")
  })
})

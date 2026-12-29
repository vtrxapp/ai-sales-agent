import { describe, expect, it } from "vitest"

import { canEditMessage, canRejectMessage, messageState, type MessageFacts } from "./message-state"

const facts = (over: Partial<MessageFacts> = {}): MessageFacts => ({
  status: "DRAFT",
  validationStatus: "PASSED",
  doNotContact: false,
  channelReady: true,
  hasAddress: true,
  retryable: null,
  ...over,
})

describe("messageState", () => {
  it("offers approving, never sending, until a message is approved", () => {
    expect(messageState(facts())).toBe("approve")
    expect(messageState(facts({ status: "NEEDS_REVIEW" }))).toBe("approve")
    expect(messageState(facts({ status: "READY_TO_SEND" }))).toBe("send")
  })
  it("won't offer approving or sending when the checks failed", () => {
    for (const status of ["DRAFT", "NEEDS_REVIEW", "READY_TO_SEND", "FAILED"] as const) {
      expect(messageState(facts({ status, validationStatus: "FAILED" }))).toBe("fix")
    }
  })
  it("blocks everything unsent while Do Not Contact is on", () => {
    for (const status of ["DRAFT", "NEEDS_REVIEW", "READY_TO_SEND", "FAILED"] as const) {
      expect(messageState(facts({ status, doNotContact: true }))).toBe("blocked")
    }
    expect(messageState(facts({ status: "SENT", doNotContact: true }))).toBe("sent")
  })
  it("says why an approved message can't be sent yet", () => {
    expect(messageState(facts({ status: "READY_TO_SEND", channelReady: false }))).toBe("not_set_up")
    expect(messageState(facts({ status: "READY_TO_SEND", hasAddress: false }))).toBe("no_address")
  })
  it("offers Retry only when trying again can help", () => {
    expect(messageState(facts({ status: "FAILED", retryable: true }))).toBe("failed_retry")
    expect(messageState(facts({ status: "FAILED", retryable: false }))).toBe("failed_final")
    expect(messageState(facts({ status: "FAILED", retryable: true, channelReady: false }))).toBe("not_set_up")
  })
  it("leaves sent and sending messages alone", () => {
    expect(canEditMessage("SENT")).toBe(false)
    expect(canEditMessage("SENDING")).toBe(false)
    expect(canRejectMessage("SENDING")).toBe(false)
    expect(canRejectMessage("CANCELLED")).toBe(false)
    expect(canEditMessage("CANCELLED")).toBe(true)
  })
})

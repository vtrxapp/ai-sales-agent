import type { Enums } from "@/lib/types/database.types"

/** The one thing that is true of a message now, which decides what can be done with it. */
export type MessageState =
  | "sending"
  | "sent"
  | "rejected"
  | "blocked" // Do Not Contact is on
  | "fix"
  | "approve"
  | "approved"
  | "not_set_up"
  | "no_address"
  | "send"
  | "failed_retry"
  | "failed_final"

export type MessageFacts = {
  status: Enums<"outreach_draft_status">
  validationStatus: Enums<"validation_status">
  doNotContact: boolean
  /** Is this way of sending set up? */
  channelReady: boolean
  hasAddress: boolean
  /** false when the last try failed in a way that trying again can't help. */
  retryable: boolean | null | undefined
}

// Only decides what the screen offers. The server checks every one of these
// again before it approves or sends anything.
export function messageState(facts: MessageFacts): MessageState {
  if (facts.status === "SENT") return "sent"
  if (facts.status === "SENDING") return "sending"
  if (facts.status === "CANCELLED") return "rejected"
  if (facts.doNotContact) return "blocked"
  if (facts.validationStatus !== "PASSED") return "fix"
  if (facts.status === "DRAFT" || facts.status === "NEEDS_REVIEW") return "approve"
  if (facts.status === "APPROVED") return "approved"
  if (facts.status === "FAILED" && facts.retryable === false) return "failed_final"
  if (!facts.channelReady) return "not_set_up"
  if (!facts.hasAddress) return "no_address"
  return facts.status === "FAILED" ? "failed_retry" : "send"
}

export const canEditMessage = (status: Enums<"outreach_draft_status">) => status !== "SENT" && status !== "SENDING"
export const canRejectMessage = (status: Enums<"outreach_draft_status">) =>
  canEditMessage(status) && status !== "CANCELLED"

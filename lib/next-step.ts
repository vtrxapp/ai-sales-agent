import type { LoopStep } from "@/lib/sales-loop"
import { PRIORITY_LABELS } from "@/lib/labels"
import { splitVersions } from "@/lib/outreach/versions"
import type { NextAction } from "@/lib/services/next-action-service"
import type { Enums, Tables } from "@/lib/types/database.types"

/** How far the newest first message to a business has got. */
export type Progress = "none" | "fix" | "approve" | "send" | "failed" | "sending" | "sent"

export function messageProgress(
  drafts: Pick<
    Tables<"outreach_drafts">,
    "id" | "variant" | "generated_at" | "sales_strategy_id" | "status" | "validation_status"
  >[]
): Progress {
  const { current } = splitVersions(drafts)
  const has = (...statuses: Enums<"outreach_draft_status">[]) => current.some((draft) => statuses.includes(draft.status))
  if (has("READY_TO_SEND", "APPROVED")) return "send"
  if (has("FAILED")) return "failed"
  if (has("SENDING")) return "sending"
  if (has("SENT")) return "sent"
  const open = current.filter((draft) => draft.status !== "CANCELLED")
  if (open.length === 0) return "none"
  // The first one is the version people land on, so the card talks about that one.
  return open[0].validation_status === "PASSED" ? "approve" : "fix"
}

export type StudyKind = "research" | "website" | "score"

export type NextStep = {
  title: string
  reason: string
  /** Runs one of the paid study steps right there. */
  run?: StudyKind
  /** Goes to where the step is done. */
  go?: { label: string; href: string }
  /** The app has no feature for this step: offer the stage instead of a button. */
  stage?: boolean
  /** Nothing to do: a quiet card, not the accent one. */
  quiet?: boolean
}

/**
 * The recommendation from next-action-service, in plain words, with the one
 * thing that does it. What is recommended is decided there; this only says it.
 */
export function nextStep({
  action,
  businessId,
  stage,
  doNotContact,
  progress,
  opportunity,
  conversationId,
}: {
  action: NextAction
  businessId: string
  stage: Enums<"pipeline_status">
  doNotContact: boolean
  progress: Progress
  opportunity: { id: string; title: string; priority: Enums<"opportunity_priority"> } | null
  conversationId: string | null
}): NextStep {
  const page = `/prospects/${businessId}`
  const contacting: NextAction[] = [
    "ADD_CONTACT",
    "PREPARE_OUTREACH",
    "FOLLOW_UP",
    "RESPOND_TO_PROSPECT",
    "SCHEDULE_MEETING",
    "SEND_PROPOSAL",
  ]
  if (doNotContact && contacting.includes(action)) {
    return {
      title: "Leave them be",
      reason: "Do Not Contact is on, so nothing can be written or sent to this business.",
      quiet: true,
    }
  }
  switch (action) {
    case "RESEARCH_BUSINESS":
      return {
        title: "Research this business",
        reason: "Nothing has been looked up yet. Research finds what they do and where you could help.",
        run: "research",
      }
    case "AUDIT_WEBSITE":
      return {
        title: "Check their website",
        reason: "They have a website that hasn't been checked. Its problems are the best reasons to get in touch.",
        run: "website",
      }
    case "SCORE_LEAD":
      return {
        title: "Score this lead",
        reason: "The research is done. A score shows whether they're worth your time.",
        run: "score",
      }
    case "REVIEW_OPPORTUNITY":
      return {
        title: "Review the best opportunity",
        reason: opportunity
          ? `“${opportunity.title}” is ${PRIORITY_LABELS[opportunity.priority].toLowerCase()} and nobody has looked at it yet. Mark it a good fit before you write.`
          : "There's an opportunity nobody has looked at yet. Mark it a good fit before you write.",
        go: { label: "Review opportunity", href: `${page}?tab=research#opportunities` },
      }
    case "ADD_CONTACT":
      return {
        title: "Add a contact",
        reason: "There's nobody to write to yet. A name makes a better message.",
        go: { label: "Add a contact", href: `${page}#contacts` },
      }
    case "PREPARE_OUTREACH": {
      const go = (label: string) => ({ label, href: `${page}?tab=outreach#message` })
      switch (progress) {
        case "fix":
          return { title: "Fix the message", reason: "A message is written, but it didn't pass its checks.", go: go("Fix message") }
        case "approve":
          return { title: "Read the message", reason: "A message is written and waiting for your approval.", go: go("Read message") }
        case "send":
          return { title: "Send the message", reason: "It's approved. You'll see it once more before it goes.", go: go("Open message") }
        case "failed":
          return { title: "The message wasn't sent", reason: "See what went wrong and what you can do.", go: go("Open message") }
        case "sending":
          return { title: "The message is being sent", reason: "Look again in a moment to see how it went.", go: go("Open message") }
        case "sent":
          return {
            title: "Message sent",
            reason: "If that was your first message to them, move them to Contacted.",
            stage: true,
          }
        default:
          return {
            title: "Write to them",
            reason: "You know what to offer and who to ask for. Have a message written, then read it.",
            go: go("Prepare message"),
          }
      }
    }
    case "RESPOND_TO_PROSPECT":
      return {
        title: "They need your reply",
        reason: "They wrote back and are waiting for an answer.",
        go: { label: "Open conversation", href: conversationId ? `/responses/${conversationId}` : "/responses" },
      }
    case "FOLLOW_UP":
      return {
        title: "Follow up",
        reason: "You wrote to them and they haven't answered. Think about calling. If something changes, change the stage.",
        stage: true,
      }
    case "SCHEDULE_MEETING":
      return {
        title: "Arrange a meeting",
        reason: "They replied. Agree a time with them, then move them to Meeting.",
        stage: true,
      }
    case "SEND_PROPOSAL":
      return {
        title: "Send a proposal",
        reason: "You've met. Send them your proposal yourself, then move them to Proposal sent.",
        stage: true,
      }
    case "NO_ACTION":
      if (stage === "WON") return { title: "Won", reason: "They're a customer. There's nothing left to do here.", quiet: true }
      if (stage === "LOST") return { title: "Lost", reason: "This one didn't work out. There's nothing left to do here.", quiet: true }
      if (stage === "PROPOSAL")
        return { title: "Waiting for their decision", reason: "They have your proposal. Mark them Won or Lost when you know.", quiet: true }
      return { title: "Nothing to suggest right now", reason: "Everything the app can check is done. The next move is yours.", quiet: true }
  }
}

/** Where this business is in the whole job, for the slim line at the top. */
export function prospectLoopStep(action: NextAction, stage: Enums<"pipeline_status">, progress: Progress): LoopStep {
  if (action === "RESPOND_TO_PROSPECT") return "reply"
  if (stage === "MEETING" || stage === "PROPOSAL" || stage === "WON" || stage === "LOST") return "win"
  if (stage === "CONTACTED" || stage === "REPLIED") return "reply"
  if (progress === "send" || progress === "failed" || progress === "sending" || progress === "sent") return "send"
  if (progress === "approve" || progress === "fix") return "approve"
  return action === "PREPARE_OUTREACH" || action === "ADD_CONTACT" ? "write" : "study"
}

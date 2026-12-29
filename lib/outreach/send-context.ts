import "server-only"

import { getEmailConfigStatus, getWhatsAppConfigStatus } from "@/lib/outreach"
import { resolveRecipient } from "@/lib/services/outreach-send-service"
import type { Enums, Tables } from "@/lib/types/database.types"

/** Who a message would go to and from, for showing before it is sent. */
export type SendContext = {
  name: string | null
  /** The WhatsApp number or email address; null when there isn't one. */
  address: string | null
  /** Whether this way of sending is set up. */
  ready: boolean
  sender: string | null
}

// Uses the very checks the sending code uses, so the screen can't promise
// something else. Sending checks all of it again itself.
export function sendContext(
  channel: Enums<"outreach_channel">,
  contact: Tables<"contacts"> | null,
  business: Tables<"businesses">
): SendContext {
  const recipient = resolveRecipient(channel, contact, business)
  const name = recipient?.name ?? null
  if (channel === "WHATSAPP") {
    const status = getWhatsAppConfigStatus()
    return {
      name,
      address: recipient?.phone ?? null,
      ready: status.configured,
      sender: status.configured ? status.phoneNumberId : null,
    }
  }
  const status = getEmailConfigStatus()
  return {
    name,
    address: recipient?.email ?? null,
    ready: status.configured,
    sender: status.configured ? status.fromEmail : null,
  }
}

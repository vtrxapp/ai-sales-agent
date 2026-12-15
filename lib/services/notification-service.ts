import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/types/database.types"
import { buildNotifications, NOTIFICATION_LIMIT, type NotificationItem } from "@/lib/notifications"

export async function listNotifications(supabase: SupabaseClient<Database>): Promise<NotificationItem[]> {
  const [replies, activities] = await Promise.all([
    supabase
      .from("inbound_messages")
      .select("id, conversation_id, business_id, sender_identifier, message_body, received_at, businesses(name)")
      .order("received_at", { ascending: false })
      .limit(NOTIFICATION_LIMIT),
    supabase
      .from("activities")
      .select("id, entity_type, entity_id, campaign_id, description, created_at")
      .order("created_at", { ascending: false })
      .limit(NOTIFICATION_LIMIT),
  ])
  if (replies.error) throw new Error(`Failed to load replies: ${replies.error.message}`)
  if (activities.error) throw new Error(`Failed to load activity: ${activities.error.message}`)
  return buildNotifications(replies.data, activities.data)
}

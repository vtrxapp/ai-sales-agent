import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Json, Tables } from "@/lib/types/database.types"

export type LogActivityInput = {
  entityType: string
  entityId?: string | null
  activityType: string
  description: string
  productId?: string | null
  campaignId?: string | null
  actorId?: string | null
  metadata?: Record<string, Json>
}

function activityRow(input: LogActivityInput) {
  return {
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    activity_type: input.activityType,
    description: input.description,
    product_id: input.productId ?? null,
    campaign_id: input.campaignId ?? null,
    actor_id: input.actorId ?? null,
    metadata: input.metadata ?? {},
  }
}

export async function logActivity(
  supabase: SupabaseClient<Database>,
  input: LogActivityInput
): Promise<Tables<"activities">> {
  const { data, error } = await supabase.from("activities").insert(activityRow(input)).select().single()

  if (error) throw new Error(`Failed to log activity: ${error.message}`)
  return data
}

const RETRY_WAITS_MS = [200, 800]

/**
 * For something that has already been saved and must not be reported as
 * failed because its history line couldn't be written. Tries again after a
 * short wait and never throws. Every try carries the same id, so a line that
 * was written although its answer got lost is not written twice.
 */
export async function logCompletedActivity(
  supabase: SupabaseClient<Database>,
  input: LogActivityInput
): Promise<boolean> {
  const row = { id: crypto.randomUUID(), ...activityRow(input) }
  let problem = ""
  for (const wait of [0, ...RETRY_WAITS_MS]) {
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait))
    try {
      const { error } = await supabase.from("activities").insert(row)
      if (!error || error.code === "23505") return true
      problem = error.code || "no code"
    } catch {
      problem = "no answer"
    }
  }
  // Ids only: descriptions hold business names.
  console.error(`History line not written (${problem}): ${input.activityType} on ${input.entityType} ${input.entityId}`)
  return false
}

export async function listRecentActivities(
  supabase: SupabaseClient<Database>,
  limit = 10,
  filters?: { campaignId?: string; entityType?: string; entityId?: string }
): Promise<Tables<"activities">[]> {
  let query = supabase
    .from("activities")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit)

  if (filters?.campaignId) {
    query = query.eq("campaign_id", filters.campaignId)
  }
  if (filters?.entityType) {
    query = query.eq("entity_type", filters.entityType)
  }
  if (filters?.entityId) {
    query = query.eq("entity_id", filters.entityId)
  }

  const { data, error } = await query
  if (error) throw new Error(`Failed to load activities: ${error.message}`)
  return data
}

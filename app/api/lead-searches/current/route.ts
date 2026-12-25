import { requireApiUser } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"
import { getCurrentLeadSearch, toView } from "@/lib/services/lead-search-service"

// Cheap status check (no AI calls) used to show progress and to pick a
// search back up after a reload or when returning to the app.
export async function GET() {
  const { user, response } = await requireApiUser()
  if (response) return response

  const supabase = await createClient()
  const row = await getCurrentLeadSearch(supabase, user.id)
  return Response.json({ search: row ? toView(row) : null })
}

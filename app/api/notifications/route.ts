import { requireApiUser } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"
import { countBusinessesNeedingReply } from "@/lib/services/response-dashboard-service"
import { listNotifications } from "@/lib/services/notification-service"

// Read by the top-bar bell when it loads, when it's opened, and once a
// minute, so new replies show up without reloading the page. Also carries how many
// businesses are waiting for a reply, for the menu.
export async function GET() {
  const { response } = await requireApiUser()
  if (response) return response

  try {
    const supabase = await createClient()
    const [items, needsReply] = await Promise.all([
      listNotifications(supabase),
      // Only the number beside "Replies": the bell still works without it.
      countBusinessesNeedingReply(supabase).catch(() => null),
    ])
    return Response.json({ items, needsReply }, { headers: { "Cache-Control": "no-store" } })
  } catch (err) {
    console.error("[notifications] load failed", err instanceof Error ? err.message : err)
    return Response.json({ error: "Couldn't load notifications." }, { status: 500 })
  }
}

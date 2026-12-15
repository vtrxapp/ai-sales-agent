import { getCurrentUser } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"
import { listNotifications } from "@/lib/services/notification-service"

// Read by the top-bar bell when it loads, when it's opened, and once a
// minute, so new replies show up without reloading the page.
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Signed out" }, { status: 401 })

  try {
    const supabase = await createClient()
    const items = await listNotifications(supabase)
    return Response.json({ items }, { headers: { "Cache-Control": "no-store" } })
  } catch (err) {
    console.error("[notifications] load failed", err instanceof Error ? err.message : err)
    return Response.json({ error: "Couldn't load notifications." }, { status: 500 })
  }
}

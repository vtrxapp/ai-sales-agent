import { requireApiUser } from "@/lib/dal"

// Asked by an open app when it shows a page from memory, which otherwise
// wouldn't reach the server and notice that access was revoked.
export async function GET() {
  const auth = await requireApiUser()
  return auth.response ?? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
}

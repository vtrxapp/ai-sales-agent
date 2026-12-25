import { type NextRequest } from "next/server"

import { updateSession } from "@/lib/supabase/middleware"

// Renamed from `middleware.ts` per the Next.js 16 file convention. This
// performs the optimistic auth check (session cookie refresh + redirect)
// on every request; real authorization still happens server-side via
// RLS and the Supabase server client - see lib/supabase/server.ts.
export async function proxy(request: NextRequest) {
  return updateSession(request)
}

// The manifest is skipped because phones fetch it without the sign-in cookie;
// the service worker and its offline page must load whether or not you're signed in.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest$|sw.js$|offline.html$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}

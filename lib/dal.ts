import "server-only"
import { cache } from "react"
import { redirect } from "next/navigation"
import type { User } from "@supabase/supabase-js"

import { createClient } from "@/lib/supabase/server"
import { signInProblem } from "@/lib/supabase/sign-in-problem"
import type { Tables } from "@/lib/types/database.types"

// Data Access Layer: the one place Server Components/Actions/Route
// Handlers go to find out who's signed in. proxy.ts already redirects
// unauthenticated requests away from protected routes (optimistic check);
// this is the real, per-request check close to the data.
export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})

// Who is signed in, from the token's verified signature. proxy.ts has already
// asked the Supabase server whether the session is still allowed, so this
// doesn't make the page wait for the same answer twice. Only for reading and
// display: anything that changes data uses requireUser below.
export const requireSession = cache(async (): Promise<{ id: string; email?: string }> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data) redirect("/login")
  return { id: data.claims.sub, email: data.claims.email }
})

export const requireUser = cache(async () => {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  return user
})

/** For Route Handlers: the signed-in user, or the response to send back. */
export async function requireApiUser(): Promise<{ user: User; response?: never } | { user?: never; response: Response }> {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (user) return { user }
  const { body, status } = signInProblem(error)
  return { response: Response.json(body, { status }) }
}

export const getCurrentProfile = cache(async (): Promise<Tables<"profiles"> | null> => {
  const user = await requireSession()

  const supabase = await createClient()
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  return data
})

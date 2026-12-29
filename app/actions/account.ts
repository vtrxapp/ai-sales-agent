"use server"

import { revalidatePath } from "next/cache"

import { requireUser } from "@/lib/dal"
import { usernameSchema } from "@/lib/profile"
import { createClient } from "@/lib/supabase/server"

export type AccountState = { error?: string; success?: string } | null

// The username is shown in the app only. Sign-in still uses email and
// password; this never touches the auth account.
export async function updateUsernameAction(_prev: AccountState, formData: FormData): Promise<AccountState> {
  const user = await requireUser()
  const parsed = usernameSchema.safeParse(formData.get("username") ?? "")
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid username." }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data })
    .eq("id", user.id)
    .select("id")
  if (error) return { error: "Couldn't save your username. Please try again." }
  if (!data || data.length === 0) return { error: "Your profile wasn't found, so the username wasn't saved." }

  revalidatePath("/", "layout")
  return { success: "Username saved." }
}

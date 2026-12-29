import * as z from "zod"

export const usernameSchema = z
  .string()
  .trim()
  .min(2, { error: "Use at least 2 characters." })
  .max(40, { error: "Use 40 characters or fewer." })
  .regex(/^[\p{L}\p{N} ._'-]+$/u, { error: "Use letters, numbers, spaces, dots, dashes or underscores only." })

// What the top bar shows: the username if one is set, otherwise the part of
// the email before the @, so a new account never shows a full address.
export function displayName(username: string | null | undefined, email: string | null | undefined): string {
  const name = username?.trim()
  if (name) return name
  const local = email?.split("@")[0]?.trim()
  return local || "Account"
}

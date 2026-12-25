import { isAuthApiError, isAuthRetryableFetchError } from "@supabase/supabase-js"

/**
 * The answer for a background request with no signed-in user. 401 means signed
 * out or access revoked, and makes open pages leave; 503 means the check
 * itself failed (or was rate limited), so the page stays and asks again later.
 */
export function signInProblem(error: unknown): { body: { error: string }; status: 401 | 503 } {
  const couldNotCheck = isAuthRetryableFetchError(error) || (isAuthApiError(error) && error.status === 429)
  return couldNotCheck
    ? { body: { error: "Couldn't check your sign-in just now. Try again in a moment." }, status: 503 }
    : { body: { error: "You're signed out. Sign in again to continue." }, status: 401 }
}

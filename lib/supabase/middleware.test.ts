import { beforeEach, describe, expect, it, vi } from "vitest"
import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js"
import { NextRequest } from "next/server"

const getUser = vi.fn()
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth: { getUser } }) }))

import { updateSession } from "./middleware"

const visit = (path: string) => updateSession(new NextRequest(`http://localhost${path}`))
const revoked = { data: { user: null }, error: new AuthApiError("Session not found", 403, "session_not_found") }
const unreachable = { data: { user: null }, error: new AuthRetryableFetchError("fetch failed", 0) }

const rateLimited = {
  data: { user: null },
  error: new AuthApiError("Request rate limit reached", 429, "over_request_rate_limit"),
}

describe("updateSession", () => {
  beforeEach(() => {
    getUser.mockReset()
  })

  it("lets a signed-in person through", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null })
    expect((await visit("/overview")).headers.get("location")).toBeNull()
  })

  it("sends someone whose access was revoked to sign in", async () => {
    getUser.mockResolvedValue(revoked)
    expect((await visit("/prospects")).headers.get("location")).toBe("http://localhost/login?next=%2Fprospects")
  })

  it("tells background requests that access was revoked", async () => {
    getUser.mockResolvedValue(revoked)
    expect((await visit("/api/notifications")).status).toBe(401)
  })

  it.each([
    ["the check itself failed", unreachable],
    ["the check was rate limited", rateLimited],
  ])("doesn't report signed out when %s, but still blocks", async (_, answer) => {
    getUser.mockResolvedValue(answer)
    expect((await visit("/api/notifications")).status).toBe(503)
  })

  it("keeps webhooks and the sign-in page open", async () => {
    getUser.mockResolvedValue(revoked)
    expect((await visit("/api/webhooks/resend")).status).toBe(200)
    expect((await visit("/login")).headers.get("location")).toBeNull()
  })
})

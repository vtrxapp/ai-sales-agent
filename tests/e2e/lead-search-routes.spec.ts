import { test, expect } from "@playwright/test"

// The lead-search step endpoints spend AI credits, so they must never be
// reachable without a signed-in session. (Signed-in behaviour is covered
// by the mock unit tests in lib/services/lead-search-service.test.ts;
// a live search needs real credentials and costs money, so it isn't run
// here.)
test.describe("lead search endpoints require authentication", () => {
  test("POST /api/lead-searches/:id/step does not run for a signed-out caller", async ({ request }) => {
    const response = await request.post("/api/lead-searches/00000000-0000-0000-0000-000000000000/step", {
      maxRedirects: 0,
    })
    // The app's own requests get a plain refusal, not a redirect to a page.
    expect(response.status()).toBe(401)
    expect(await response.json()).toEqual({ error: expect.any(String) })
  })

  test("GET /api/lead-searches/current does not answer a signed-out caller", async ({ request }) => {
    const response = await request.get("/api/lead-searches/current", { maxRedirects: 0 })
    // The app's own requests get a plain refusal, not a redirect to a page.
    expect(response.status()).toBe(401)
    expect(await response.json()).toEqual({ error: expect.any(String) })
  })
})

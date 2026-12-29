import { describe, expect, it } from "vitest"

import { validateMessage } from "@/lib/services/message-quality"
import { checkText } from "./check-text"

// Runs the app's own checks, so a change to their wording shows up here.
describe("checkText", () => {
  const check = (over: Partial<Parameters<typeof validateMessage>[0]>) =>
    validateMessage({
      channel: "WHATSAPP",
      messageType: "INITIAL_OUTREACH",
      subject: null,
      body: "Hello",
      businessName: "Example Gym",
      contactName: "Tariro Moyo",
      city: null,
      country: null,
      industry: null,
      opportunityTitle: "Online booking",
      opportunityType: "BOOKING_SYSTEM",
      recommendedService: "Online booking",
      evidenceText: "phone bookings only",
      ...over,
    } as Parameters<typeof validateMessage>[0]).issues.map(checkText)

  it("says what to do, with the details", () => {
    const texts = check({
      body: `We are world-class and cutting-edge. See https://example.com/a and save 45% ${"x".repeat(700)}`,
    })
    expect(texts).toContain("Name the business somewhere in the message.")
    expect(texts).toContain("Greet Tariro Moyo by name.")
    expect(texts.some((text) => /^Make it shorter: it has \d+ characters, and 700 is the most\.$/.test(text))).toBe(true)
    expect(texts).toContain("Take out the link https://example.com/a")
    expect(texts.some((text) => text.startsWith("Take out “45%”"))).toBe(true)
  })
  it("never shows a code or loses an unknown check", () => {
    for (const text of check({ channel: "EMAIL" })) expect(text).not.toMatch(/[A-Z]{3,}_/)
    expect(checkText({ code: "SOMETHING_NEW", message: "Say it differently." })).toBe("Say it differently.")
  })
})

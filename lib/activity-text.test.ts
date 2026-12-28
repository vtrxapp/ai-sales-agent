import { describe, expect, it } from "vitest"

import { readableActivity } from "./activity-text"

describe("readableActivity", () => {
  it.each([
    ['"Sample Bakery" moved from NEW to QUALIFIED.', "Sample Bakery moved from New to Good fit."],
    ['Opportunity "Online orders" moved from IDENTIFIED to QUALIFIED.', 'Opportunity "Online orders" moved from Found to Good fit.'],
    ['New opportunity "Online orders" identified (HIGH priority, score 82/100).', "New opportunity found: Online orders (82, high priority)."],
    ['"Sample Bakery" scored 91/100 (EXCEPTIONAL).', "Sample Bakery got a lead score of 91, top priority."],
    ['"Sample Bakery" was researched (1 observations, 2 new opportunities, 0 re-detected).', "Sample Bakery was researched: 1 finding and 2 new opportunities."],
    ['"Sample Bakery"\'s website was audited (COMPLETED, score 40/100).', "Sample Bakery's website was checked."],
    ['"Sample Bakery"\'s website audit could not run (NO_WEBSITE).', "Sample Bakery's website couldn't be checked: no website."],
    [
      'WHATSAPP draft ("DIRECT") generated for "Sample Bakery" (personalization 80/100, validation FAILED).',
      "WhatsApp message written for Sample Bakery (direct version, needs fixing).",
    ],
    [
      "Response draft approved and marked ready to send (EMAIL, RECOMMENDED). Not sent yet - sending is a separate, explicit step.",
      "Reply approved (email, recommended version). It hasn't been sent.",
    ],
    ["EMAIL message sent to Sample Bakery via resend.", "Message sent to Sample Bakery via email."],
    ["WHATSAPP message to Sample Bakery failed: The number is not on WhatsApp.", "Message to Sample Bakery via WhatsApp wasn't sent. The number is not on WhatsApp."],
    ["Sample Bakery replied via WHATSAPP.", "Sample Bakery replied via WhatsApp."],
    ["Reply from Sample Bakery classified as REQUEST_FOR_PRICING (positive, high urgency).", "Reply from Sample Bakery analysed: asks for a price."],
    ['"Sample Bakery" marked Do Not Contact: asked us to stop', "Sample Bakery marked as do not contact: asked us to stop"],
    ['"Sample Bakery" was added (source: ai_web_search).', "Sample Bakery was added from a lead search."],
    ['"Sample Bakery" was added (source: manual).', "Sample Bakery was added by hand."],
    ['"Sample Bakery" was added (source: import).', "Sample Bakery was added."],
    ["Response draft edited by hand (validation PASSED).", "Reply changed by hand (passed the checks)."],
    ["Outreach draft edited by hand (personalization 80/100, validation FAILED).", "Message changed by hand (needs fixing)."],
  ])("%s", (stored, shown) => {
    expect(readableActivity(stored)).toBe(shown)
  })

  it("shows anything it doesn't know exactly as it was stored", () => {
    expect(readableActivity('Campaign "ACME HIGH" was created.')).toBe('Campaign "ACME HIGH" was created.')
  })
})

import { describe, expect, it } from "vitest"

import { toWhatsAppTemplateText } from "./whatsapp-text"

describe("toWhatsAppTemplateText", () => {
  it("joins paragraphs into one line with no line breaks, tabs or long space runs", () => {
    const out = toWhatsAppTemplateText("Hi Jane,\n\nI noticed your gym\tisn't online.     Open to a quick idea?\r\n\nThanks")
    expect(out).toBe("Hi Jane, I noticed your gym isn't online. Open to a quick idea? Thanks")
    expect(out).not.toMatch(/[\n\t]| {5,}/)
  })

  it("leaves a single-line message unchanged", () => {
    expect(toWhatsAppTemplateText("Hello there - quick question?")).toBe("Hello there - quick question?")
  })
})

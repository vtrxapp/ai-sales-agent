import { describe, expect, it } from "vitest"

import { decodeHtmlEntities, htmlToReadableText, readableMessageBody, stripLeftoverCss } from "./email-text"

// Shape copied from a real provider notification email (CSS in <head>,
// table layout, entities) - the kind of message that used to render as a
// wall of CSS on the Responses page.
const NOTIFICATION_HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Notice</title>
<style>html { width: 100%; overflow-x: hidden;}
.mail-template .content-portion p { margin: 0 0 14px 0; font-size: 15px;}
.mail-template-table { width: max-content !important; }</style></head>
<body><div class="mail-template"><table><tr><td>
<p>Hello,</p><p>Greetings from the mail team.</p>
<p>The current MX records&nbsp;are:</p>
<table><tr><th>Priority</th><th>MX Records</th></tr><tr><td>9</td><td>inbound-smtp.example.com.</td></tr></table>
<p>Regards,<br>Mail Team &amp; Support</p>
<!-- tracking comment -->
<script>var x = 1;</script>
</td></tr></table></div></body></html>`

describe("htmlToReadableText", () => {
  it("drops <head>, <style>, <script> and comments so no CSS or code leaks into the text", () => {
    const text = htmlToReadableText(NOTIFICATION_HTML)
    expect(text).not.toMatch(/overflow-x|font-size|!important|var x|tracking comment|Notice/)
    expect(text).toContain("Hello,")
    expect(text).toContain("Greetings from the mail team.")
  })

  it("keeps paragraph and line breaks and decodes entities", () => {
    const text = htmlToReadableText(NOTIFICATION_HTML)
    expect(text).toContain("The current MX records are:")
    expect(text).toContain("Regards,\nMail Team & Support")
    expect(text.split("\n").length).toBeGreaterThan(4)
  })

  it("returns an empty string for empty input", () => {
    expect(htmlToReadableText("")).toBe("")
  })
})

describe("decodeHtmlEntities", () => {
  it("decodes accented letters and currency symbols", () => {
    expect(decodeHtmlEntities("caf&eacute; &Eacute;cole &euro;5 &pound;3")).toBe("caf\u00e9 \u00c9cole \u20ac5 \u00a33")
  })

  it("decodes named, decimal and hex entities and leaves unknown ones alone", () => {
    expect(decodeHtmlEntities("a&nbsp;b &amp; c &#39;d&#39; &#x2019; &unknownthing;")).toBe("a b & c 'd' ’ &unknownthing;")
  })
})

describe("stripLeftoverCss", () => {
  const stored =
    "html { width: 100%; overflow-x: hidden;}body { margin: 0; padding: 0;}.mail-template,.mail-template *::before { box-sizing: border-box;}" +
    ".mail-template-table { width: max-content !important; min-width: 100%;} &nbsp; &nbsp; Hello, Greetings from the mail team. Regards, Mail Team"

  it("removes CSS rule blocks that older ingestion stored in front of the real message", () => {
    const cleaned = readableMessageBody(stored)
    expect(cleaned).toBe("Hello, Greetings from the mail team. Regards, Mail Team")
  })

  it("leaves ordinary messages with a stray brace untouched", () => {
    const normal = "Hi, yes we're interested {please call}: tomorrow works; thanks"
    expect(stripLeftoverCss(normal)).toBe(normal)
  })

  it("removes a single leading CSS rule too", () => {
    expect(readableMessageBody("body { margin: 0; } Hello there")).toBe("Hello there")
  })

  it("keeps CSS that appears inside the sender's message (not at the start)", () => {
    const msg = "Here is the snippet you asked for: a { color: red; } b { color: blue; } Thanks"
    expect(readableMessageBody(msg)).toBe(msg)
  })

  it("removes @media blocks with nested rules", () => {
    const withMedia = "a { color: red; } b { color: blue; } @media (max-width: 600px) { .x { width: 100%; } } Real text here"
    expect(stripLeftoverCss(withMedia)).toBe("Real text here")
  })
})

describe("readableMessageBody", () => {
  it("returns plain messages exactly as received, including literal entity-looking text", () => {
    expect(readableMessageBody("Thanks, please send pricing.")).toBe("Thanks, please send pricing.")
    expect(readableMessageBody("Use &amp; in HTML, & here")).toBe("Use &amp; in HTML, & here")
  })

  it("handles null/empty", () => {
    expect(readableMessageBody(null)).toBe("")
    expect(readableMessageBody("")).toBe("")
  })
})

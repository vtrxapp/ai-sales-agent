// Turns inbound email content into plain, readable text. Pure functions
// (no server-only import) so they can run both at ingestion time and at
// display time for messages stored before this cleanup existed.

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  ndash: "-",
  mdash: "-",
  hellip: "...",
  copy: "(c)",
  reg: "(R)",
  trade: "(TM)",
  bull: "*",
  middot: "*",
  zwnj: "",
  zwj: "",
}

// Latin-1 named entities (&nbsp; .. &yuml;, code points 160-255) - covers
// accented letters and common symbols such as &eacute; &pound; &copy;.
const LATIN1_NAMES =
  "nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml".split(
    " "
  )
const CASE_SENSITIVE_ENTITIES: Record<string, string> = Object.fromEntries(
  LATIN1_NAMES.map((name, i) => [name, String.fromCodePoint(160 + i)])
)
Object.assign(CASE_SENSITIVE_ENTITIES, { euro: "\u20ac", hellip: "...", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"' })

export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1] === "x" || entity[1] === "X" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return match
      return String.fromCodePoint(code)
    }
    // Plain ASCII-ish replacements first (keeps &nbsp; as a normal space),
    // then the full Latin-1 table, which is case-sensitive (&Eacute; vs &eacute;).
    const named = NAMED_ENTITIES[entity.toLowerCase()] ?? CASE_SENSITIVE_ENTITIES[entity]
    return named ?? match
  })
}

function tidyWhitespace(text: string): string {
  return text
    .replace(/ /g, " ")
    .replace(/[​-‍﻿]/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

// Converts an HTML email body to readable plain text: drops content that
// is never meant to be read (<head>, <style>, <script>, comments), keeps
// paragraph and line breaks, and decodes HTML entities. The previous
// tag-only stripping left the contents of <style> blocks behind, which is
// why some messages showed up as a wall of CSS.
export function htmlToReadableText(html: string): string {
  if (!html) return ""
  let text = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<head[\s>][\s\S]*?<\/head>/gi, " ")
    .replace(/<(style|script|noscript|title|template)[\s>][\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[\s>]/gi, (m) => `\n* ${m}`)
    .replace(/<\/(p|div|tr|table|h[1-6]|li|ul|ol|blockquote|section|article|header|footer)>/gi, "\n")
    .replace(/<(p|div|tr|table|h[1-6]|blockquote|section|article)[\s>]/gi, (m) => `\n${m}`)
    .replace(/<[^>]*>/g, " ")
  text = decodeHtmlEntities(text)
  return tidyWhitespace(text)
}

// A CSS rule: selector text followed by a { ... } block of
// "property: value;" declarations, or an @-rule block (@media etc.).
// Selector characters: a ":" or "." must be directly followed by a name
// (a:hover, .class), which sentence punctuation ("for: a", "end. Next")
// never is - so ordinary prose before a "{" isn't mistaken for a selector.
const CSS_RULE_SOURCE = String.raw`(?:[^{}\n!?':.]|:(?=[a-z:-])|\.(?=[a-z_-])){0,300}\{\s*(?:[-a-z]+\s*:[^{}]*;?\s*)+\}`
const CSS_AT_BLOCK_SOURCE = String.raw`@(?:media|font-face|supports|keyframes|-webkit-keyframes|import|charset)[^{;]*(?:\{(?:[^{}]|\{[^{}]*\})*\}|;)`
// Only a run of CSS at the very START of a body is treated as leftover
// styling: that's exactly where an HTML email's <style> block ended up
// under the old ingestion. CSS-looking text later in a message (e.g.
// someone sending a code example) is the sender's content and is kept.
const LEADING_CSS = new RegExp(`^(?:\\s*(?:${CSS_AT_BLOCK_SOURCE}|${CSS_RULE_SOURCE}))+`, "i")

export function stripLeftoverCss(text: string): string {
  if (!text) return text
  const match = text.match(LEADING_CSS)
  if (!match) return text
  return text.slice(match[0].length).trimStart()
}

// Display-time helper for stored inbound message bodies. Bodies stored
// before htmlToReadableText existed may start with CSS from the email's
// <style> block and still contain HTML entities; those (and only those)
// are cleaned. Any other body is shown exactly as received.
export function readableMessageBody(body: string | null | undefined): string {
  if (!body) return ""
  const withoutCss = stripLeftoverCss(body)
  if (withoutCss === body) return body
  const cleaned = tidyWhitespace(decodeHtmlEntities(withoutCss))
  return cleaned.length > 0 ? cleaned : body
}

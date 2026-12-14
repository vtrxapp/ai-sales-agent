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

export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code = entity[1] === "x" || entity[1] === "X" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return match
      return String.fromCodePoint(code)
    }
    const named = NAMED_ENTITIES[entity.toLowerCase()]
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
// "property: value;" declarations. Used to find CSS that older ingestion
// left in stored message bodies.
const CSS_RULE = /[^{}\n]{0,300}\{\s*(?:[-a-z]+\s*:[^{}]*;?\s*)+\}/gi
const CSS_AT_BLOCK = /@(media|font-face|supports|keyframes|-webkit-keyframes|import|charset)[^{;]*(\{(?:[^{}]|\{[^{}]*\})*\}|;)/gi

// Removes leftover CSS from message bodies stored before
// htmlToReadableText existed. Only acts when the text clearly contains
// CSS (at least two rule blocks), so ordinary messages that happen to
// contain a curly brace are left untouched.
export function stripLeftoverCss(text: string): string {
  if (!text) return text
  const ruleCount = (text.match(CSS_RULE) ?? []).length
  if (ruleCount < 2) return text
  const cleaned = text.replace(CSS_AT_BLOCK, " ").replace(CSS_RULE, " ")
  return tidyWhitespace(cleaned)
}

// Display-time helper for any stored inbound message body.
export function readableMessageBody(body: string | null | undefined): string {
  if (!body) return ""
  const cleaned = stripLeftoverCss(decodeHtmlEntities(body))
  return cleaned.length > 0 ? cleaned : body
}

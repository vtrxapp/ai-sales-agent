export type CheckIssue = { code: string; message: string }

const quoted = (text: string, pattern: RegExp) => text.match(pattern)?.[1]?.trim()

/**
 * What to do about a failed check, in plain words. The stored text explains
 * the rule; this says how to fix it, keeping its details (names, figures).
 */
export function checkText({ code, message }: CheckIssue): string {
  switch (code) {
    case "MISSING_BUSINESS_NAME":
      return "Name the business somewhere in the message."
    case "CONTACT_NAME_MISMATCH": {
      const name = quoted(message, /does not address (.+) by name/)
      return name ? `Greet ${name} by name.` : "Greet the person by name."
    }
    case "UNFILLED_PLACEHOLDER":
      return "Fill in the gap that was left, such as [Business] or {{name}}."
    case "EXCESSIVE_LENGTH": {
      const length = quoted(message, /is (\d+) characters/)
      const limit = quoted(message, /the (\d+)-character/)
      return length && limit
        ? `Make it shorter: it has ${length} characters, and ${limit} is the most.`
        : "Make it shorter."
    }
    case "TOO_SHORT":
      return "Say a little more: it's too short to be a real message."
    case "GENERIC_LANGUAGE": {
      const phrases = quoted(message, /language: (.+?)\.?$/)
      return phrases
        ? `Take out the sales talk: ${phrases
            .split(", ")
            .map((phrase) => `“${phrase}”`)
            .join(", ")}.`
        : "Take out the sales talk."
    }
    case "SUSPICIOUS_URL": {
      const url = quoted(message, /a URL \((.+?)\) - /)
      return url ? `Take out the link ${url}` : "Take out the link."
    }
    case "UNSUPPORTED_STATISTIC": {
      const figure = quoted(message, /a figure \("(.+?)"\)/)
      return `Take out ${figure ? `“${figure}”` : "the figure"}: it isn't in anything that was found about them.`
    }
    case "MISSING_EVIDENCE_ANCHOR":
      return "Mention something that was found about this business."
    case "MISSING_SUBJECT":
      return "Add a subject line."
    default:
      return message
  }
}

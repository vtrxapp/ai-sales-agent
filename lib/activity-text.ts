import {
  CHANNEL_LABELS,
  leadClassificationLabel,
  pipelineStatusLabel,
  plural,
  PRIORITY_LABELS,
  statusOf,
  VARIANT_LABELS,
} from "@/lib/labels"
import type { Enums } from "@/lib/types/database.types"

// Activity is stored as a finished sentence, and many of those sentences hold
// the app's own codes ("moved from NEW to QUALIFIED"). This says them in plain
// words when they are shown. What is stored never changes, and a sentence this
// doesn't recognise is shown as it is.

const channel = (value: string) => {
  const label = CHANNEL_LABELS[value as Enums<"recommended_channel">]
  return label === "Email" ? "email" : (label ?? value.toLowerCase())
}
const variant = (value: string) => (VARIANT_LABELS[value as Enums<"outreach_variant">] ?? value).toLowerCase()
const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const opportunity = (value: string) => statusOf("opportunity", value).label

const SOURCES: Record<string, string> = { ai_web_search: " from a lead search", manual: " by hand" }

const RULES: [RegExp, (...parts: string[]) => string][] = [
  [/^"(.+)" moved from ([A-Z_]+) to ([A-Z_]+)\.$/, (name, from, to) =>
    `${name} moved from ${pipelineStatusLabel(from)} to ${pipelineStatusLabel(to)}.`],
  [/^Opportunity "(.+)" moved from ([A-Z_]+) to ([A-Z_]+)\.$/, (title, from, to) =>
    `Opportunity "${title}" moved from ${opportunity(from)} to ${opportunity(to)}.`],
  [/^New opportunity "(.+)" identified \(([A-Z_]+) priority, score (\d+)\/100\)\.$/, (title, priority, score) =>
    `New opportunity found: ${title} (${score}, ${(PRIORITY_LABELS[priority as Enums<"opportunity_priority">] ?? priority).toLowerCase()}).`],
  [/^"(.+)" scored (\d+)\/100 \(([A-Z_]+)\)\.$/, (name, score, band) =>
    `${name} got a lead score of ${score}, ${leadClassificationLabel(band).toLowerCase()}.`],
  [/^"(.+)" was researched \((\d+) observations?, (\d+) new opportunit(?:y|ies), \d+ re-detected\)\.$/, (name, seen, found) =>
    `${name} was researched: ${plural(Number(seen), "finding")} and ${plural(Number(found), "new opportunity", "new opportunities")}.`],
  [/^"(.+)"'s website was audited \(([A-Z_]+).*\)\.?$/, (name, result) =>
    result === "COMPLETED"
      ? `${name}'s website was checked.`
      : `${name}'s website was checked: ${statusOf("websiteCheck", result).label.toLowerCase()}.`],
  [/^"(.+)"'s website audit could not run \(([A-Z_]+)\)\.$/, (name, result) =>
    `${name}'s website couldn't be checked: ${statusOf("websiteCheck", result).label.toLowerCase()}.`],
  [/^([A-Z]+) draft \("([A-Z]+)"\) generated for "(.+)" \(personalization \d+\/100, validation ([A-Z]+)\)\.$/, (via, kind, name, checks) =>
    `${upperFirst(channel(via))} message written for ${name} (${variant(kind)} version, ${checks === "PASSED" ? "passed the checks" : "needs fixing"}).`],
  [/^(Response|Outreach) draft approved and marked ready to send \(([A-Z]+), ([A-Z]+)\)\.[\s\S]*$/, (kind, via, version) =>
    `${kind === "Response" ? "Reply" : "Message"} approved (${channel(via)}, ${variant(version)} version). It hasn't been sent.`],
  [/^Outreach draft rejected \(([A-Z]+), ([A-Z]+)\)\.$/, (via, version) =>
    `Message rejected (${channel(via)}, ${variant(version)} version).`],
  [/^Sales strategy generated for "(.+)" targeting "(.+)" \(channel: ([A-Z]+)\)\.$/, (name, target, via) =>
    via === "NONE" ? `Sales plan made for ${name}: ${target}.` : `Sales plan made for ${name}: ${target}, by ${channel(via)}.`],
  [/^Sending ([A-Z]+) message to (.+)\.\.\.$/, (via, name) => `Sending a message to ${name} via ${channel(via)}.`],
  [/^([A-Z]+) message sent to (.+) via \S+\.$/, (via, name) => `Message sent to ${name} via ${channel(via)}.`],
  [/^([A-Z]+) message to (.+?) failed: ([\s\S]*)$/, (via, name, why) =>
    `Message to ${name} via ${channel(via)} wasn't sent. ${why}`],
  [/^Retrying ([A-Z]+) send\.$/, (via) => `Trying again to send by ${channel(via)}.`],
  [/^(.+) replied via ([A-Z]+)\.$/, (name, via) => `${name} replied via ${channel(via)}.`],
  [/^Reply from (.+) classified as ([A-Z_]+) \(.*\)\.$/, (name, intent) =>
    `Reply from ${name} analysed: ${statusOf("intent", intent).label.toLowerCase()}.`],
  [/^An (inbound|unmatched) ([A-Z]+) message (.*)$/, (_kind, via, rest) =>
    `A ${via === "EMAIL" ? "new email" : `new ${channel(via)} message`} ${rest}`],
  [/^"(.+)" was added \(source: (.+)\)\.$/, (name, source) => `${name} was added${SOURCES[source] ?? ""}.`],
  [/^(Response|Outreach) draft edited by hand \(.*validation ([A-Z]+)\)\.$/, (kind, checks) =>
    `${kind === "Response" ? "Reply" : "Message"} changed by hand (${checks === "PASSED" ? "passed the checks" : "needs fixing"}).`],
  [/^"(.+)" marked Do Not Contact([\s\S]*)$/, (name, why) => `${name} marked as do not contact${why}`],
  [/^"(.+)" is no longer marked Do Not Contact\.$/, (name) => `${name} is no longer marked as do not contact.`],
]

export function readableActivity(description: string): string {
  for (const [pattern, say] of RULES) {
    const match = pattern.exec(description)
    if (match) return say(...match.slice(1))
  }
  return description
}

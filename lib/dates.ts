// One way of writing dates and times everywhere, always in Harare time, so
// the same moment reads the same on a server, a laptop and a phone abroad.

const HARARE = "Africa/Harare"

const partsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: HARARE,
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
})

function parts(value: string | Date | null | undefined) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const found = Object.fromEntries(partsFormat.formatToParts(date).map((part) => [part.type, part.value]))
  return found as { year: string; month: string; day: string; hour: string; minute: string; dayPeriod: string }
}

/** "16 Dec 2026", or "" when there is no date. */
export function harareDate(value: string | Date | null | undefined): string {
  const p = parts(value)
  return p ? `${p.day} ${p.month} ${p.year}` : ""
}

/** "8 AM" on the hour, otherwise "8:05 AM". */
export function harareTime(value: string | Date | null | undefined): string {
  const p = parts(value)
  if (!p) return ""
  return p.minute === "00" ? `${p.hour} ${p.dayPeriod}` : `${p.hour}:${p.minute} ${p.dayPeriod}`
}

/** "16 Dec 2026, 8:05 AM". */
export function harareDateTime(value: string | Date | null | undefined): string {
  const date = harareDate(value)
  return date ? `${date}, ${harareTime(value)}` : ""
}

/** "Today", "Yesterday", or the date: headings for a list grouped by day. */
export function harareDayName(value: string | Date, now: Date = new Date()): string {
  const day = harareDate(value)
  if (day === harareDate(now)) return "Today"
  if (day === harareDate(new Date(now.getTime() - 24 * 60 * 60 * 1000))) return "Yesterday"
  return day
}

/** "Today, 8:05 AM", "Yesterday, 8 AM" or "16 Dec 2026, 8:05 AM". */
export function harareWhen(value: string | Date | null | undefined, now: Date = new Date()): string {
  return value && harareDate(value) ? `${harareDayName(value, now)}, ${harareTime(value)}` : ""
}

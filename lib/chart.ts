// The sums behind the charts, kept apart from the drawing so they can be tested.

/** A rounded top for the axis and three or four clean, whole steps below it. */
export function axis(max: number): { top: number; ticks: number[] } {
  if (max <= 0) return { top: 3, ticks: [0, 1, 2, 3] }
  const rough = max / 3
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max(1, Math.ceil([1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power))
  const top = Math.ceil(max / step) * step
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) }
}

/**
 * A smooth line through the points that never rises above or dips below them,
 * so it cannot suggest a value that was not there.
 */
export function linePath(points: [number, number][]): string {
  if (points.length === 0) return ""
  const slope = (i: number) => (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0])
  const tangent = points.map((_, i) => {
    if (i === 0 || i === points.length - 1) return 0
    const before = slope(i - 1)
    const after = slope(i)
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  })
  let path = `M${points[0][0]},${points[0][1]}`
  for (let i = 1; i < points.length; i++) {
    const third = (points[i][0] - points[i - 1][0]) / 3
    path += `C${points[i - 1][0] + third},${points[i - 1][1] + tangent[i - 1] * third} ${points[i][0] - third},${points[i][1] - tangent[i] * third} ${points[i][0]},${points[i][1]}`
  }
  return path
}

/** Which names fit under the axis: the latest always, then evenly back from it. */
export function labelledIndexes(count: number, plotWidth: number, room = 60): Set<number> {
  const every = Math.max(1, Math.ceil((count * room) / Math.max(1, plotWidth + room)))
  const shown = new Set<number>()
  for (let i = count - 1; i >= 0; i -= every) shown.add(i)
  return shown
}

const week = (options: Intl.DateTimeFormatOptions) => (iso: string) => {
  const parts = new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).formatToParts(new Date(`${iso}T00:00:00Z`))
  const get = (type: string) => parts.find((part) => part.type === type)?.value
  return [get("day"), get("month"), get("year")].filter(Boolean).join(" ")
}

/** The Monday a week starts on: "21 Dec". */
export const weekShort = week({ day: "numeric", month: "short" })
/** "21 Dec 2026". */
export const weekLong = week({ day: "numeric", month: "short", year: "numeric" })

/** A rate with what it is out of: "80%" and "4 of 5". */
export function rateOf(part: number, whole: number): { value: string; of: string } | null {
  if (whole === 0) return null
  // Someone who wrote first counts as a reply but not as written to.
  if (part > whole) return { value: String(part), of: "some wrote before you did, so there's no rate" }
  return { value: `${Math.round((part / whole) * 100)}%`, of: `${part.toLocaleString("en-US")} of ${whole.toLocaleString("en-US")}` }
}

// "5m ago" style relative time for feeds and the notifications panel.
export function timeAgo(iso: string, nowMs: number = Date.now()): string {
  const seconds = Math.floor((nowMs - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

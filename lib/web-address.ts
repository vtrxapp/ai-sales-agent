/** "example.com" for a web address, or null when it isn't one (so it is never made a link). */
export function webHost(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.hostname.replace(/^www\./, "") : null
  } catch {
    return null
  }
}

/**
 * Where something was seen, without claiming more than is known: "their
 * website" only when the link really is on it.
 */
export function seenWhere(sourceUrl: string | null | undefined, website: string | null | undefined) {
  const host = webHost(sourceUrl)
  if (!host) return null
  return { href: new URL(sourceUrl!).href, place: host === webHost(website) ? "their website" : host }
}

import { seenWhere } from "@/lib/web-address"

/**
 * One thing that was found. A fact says where it was seen, with the link; a
 * guess says it is one, and why. The two are never mixed up.
 */
export function Finding({
  children,
  topic,
  detail,
  sourceUrl,
  website,
  guess,
  because,
}: {
  children: React.ReactNode
  topic?: string
  detail?: string | null
  sourceUrl?: string | null
  website?: string | null
  /** Why the app thinks so. Given only for guesses. */
  guess?: string
  because?: string | null
}) {
  const seen = seenWhere(sourceUrl, website)
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <p className="max-w-[65ch] text-body font-medium">
        {topic && <span className="text-quiet">{topic}: </span>}
        {children}
      </p>
      {detail && <p className="mt-0.5 max-w-[65ch] text-body text-quiet">{detail}</p>}
      {because && <p className="mt-0.5 max-w-[65ch] text-body text-quiet">{because}</p>}
      {guess !== undefined && (
        <p className="mt-0.5 max-w-[65ch] text-note text-quiet">
          <span className="font-semibold text-ink">Our guess</span>
          {guess && `: ${guess}`}
        </p>
      )}
      {seen && guess === undefined && (
        <p className="mt-0.5 text-note text-quiet">
          Seen on{" "}
          <a
            href={seen.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-link underline underline-offset-2 hover:text-link-hover"
          >
            {seen.place}
          </a>
        </p>
      )}
    </li>
  )
}

export function Findings({ title, children, count }: { title: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null
  return (
    <div>
      <h3 className="text-body font-semibold">{title}</h3>
      <ul className="mt-2 divide-y divide-hairline">{children}</ul>
    </div>
  )
}

"use client"

import { startTransition, useActionState, useState } from "react"
import { ExternalLink, Globe, Mail, Phone, type LucideIcon } from "lucide-react"

import { saveLeadsAction } from "@/app/actions/leads"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { InkBar } from "@/components/ui/ink-bar"
import { plural } from "@/lib/labels"
import type { LeadSearchView } from "@/lib/lead-search/status"
import type { DiscoveredBusinessCandidate } from "@/lib/validations/ai-discovery"
import { webHost } from "@/lib/web-address"

/** What a search found. All are ticked to begin with; nothing is saved until asked. */
export function SearchResults({
  search,
  candidates,
}: {
  search: LeadSearchView
  candidates: DiscoveredBusinessCandidate[]
}) {
  const [state, save, saving] = useActionState(saveLeadsAction, null)
  const [picked, setPicked] = useState(() => new Set(candidates.map((_, index) => index)))

  const toggle = (index: number) =>
    setPicked((now) => {
      const next = new Set(now)
      if (!next.delete(index)) next.add(index)
      return next
    })

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData()
        data.set("search_id", search.id)
        for (const index of [...picked].sort((a, b) => a - b)) data.append("selected", String(index))
        startTransition(() => save(data))
      }}
    >
      <p className="px-1 text-body text-quiet">
        Untick any that don&apos;t belong. This list is kept, so you can come back to it.
        {search.savedCount !== null && (
          <span className="font-semibold text-ink">
            {" "}
            You already saved {plural(search.savedCount, "business", "businesses")} from it.
          </span>
        )}
      </p>
      <ul className="divide-y divide-hairline rounded-card bg-card">
        {candidates.map((candidate, index) => (
          <Result key={index} candidate={candidate} picked={picked.has(index)} onToggle={() => toggle(index)} />
        ))}
      </ul>

      <InkBar label="Save to Prospects">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="min-w-0 flex-1 basis-44 text-note text-on-night-quiet">
            {picked.size === 0 ? "Tick at least one to save it." : "Saving only adds them to Prospects. Nobody is contacted."}
          </p>
          <Button type="submit" loading={saving} disabled={picked.size === 0} className="max-sm:w-full">
            {saving ? "Saving" : `Save ${picked.size} of ${plural(candidates.length, "business", "businesses")}`}
          </Button>
        </div>
        {state?.error && !saving && (
          <p role="alert" className="mt-2 text-body font-medium text-on-night-danger">
            {state.error}
          </p>
        )}
      </InkBar>
    </form>
  )
}

function Result({
  candidate,
  picked,
  onToggle,
}: {
  candidate: DiscoveredBusinessCandidate
  picked: boolean
  onToggle: () => void
}) {
  const source = webHost(candidate.source_url)
  const facts = [candidate.industry, candidate.location ?? candidate.city].filter(Boolean).join(", ")
  const contacts: [LucideIcon, string, string | undefined][] = [
    [Phone, "Phone", candidate.phone],
    [Mail, "Email", candidate.email],
    [Globe, "Website", candidate.website && (webHost(candidate.website) ?? candidate.website)],
  ]
  const known = contacts.filter(([, , value]) => value)

  return (
    <li className="flex items-start gap-4 p-5 sm:px-6">
      <Checkbox checked={picked} onCheckedChange={onToggle} aria-label={`Save ${candidate.name}`} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <h3 className="text-row-lg font-semibold break-words">{candidate.name}</h3>
        <p className="mt-0.5 text-note text-quiet">{facts || "What they do and where wasn't found"}</p>
        {candidate.confidence < 0.5 && (
          <p className="mt-2 rounded-item bg-attention px-3 py-2 text-note text-on-attention">
            <span className="font-semibold">Not sure about this one.</span> Check the source before you save it.
          </p>
        )}
        {candidate.description && <p className="mt-2 text-body break-words">{candidate.description}</p>}
        <ul className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-note">
          {known.map(([Icon, label, value]) => (
            <li key={label} className="flex min-w-0 items-center gap-1.5">
              <Icon aria-hidden className="size-4 shrink-0 text-quiet" />
              <span className="sr-only">{label}: </span>
              <span className="min-w-0 break-words">{value}</span>
            </li>
          ))}
          {known.length === 0 && <li className="text-quiet">No contact details found</li>}
          <li>
            {source ? (
              <a
                href={candidate.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-link hover:text-link-hover"
              >
                <span>
                  Seen on {source}
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
                <ExternalLink aria-hidden className="size-4 shrink-0" />
              </a>
            ) : (
              <span className="text-quiet">No source given</span>
            )}
          </li>
        </ul>
      </div>
    </li>
  )
}

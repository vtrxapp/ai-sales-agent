"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { Search } from "lucide-react"

import { discoverLeadsAction, saveLeadsAction } from "@/app/actions/leads"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { LEAD_SEARCH_EXAMPLES } from "@/lib/lead-search-examples"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

const SEARCH_STAGES = [
  { afterSeconds: 0, label: "Searching the web for matching businesses..." },
  { afterSeconds: 10, label: "Still searching - thorough results can take up to 30 seconds..." },
  { afterSeconds: 20, label: "Almost done..." },
]

function useElapsedSeconds(active: boolean) {
  const [lastActive, setLastActive] = useState(active)
  const [elapsed, setElapsed] = useState(0)
  const startedAtRef = useRef<number | null>(null)

  // Reset synchronously when `active` flips, rather than in an effect, so
  // a new search never briefly shows the previous search's elapsed time.
  if (active !== lastActive) {
    setLastActive(active)
    setElapsed(0)
  }

  useEffect(() => {
    if (!active) {
      startedAtRef.current = null
      return
    }
    startedAtRef.current = Date.now()
    const id = setInterval(() => {
      const startedAt = startedAtRef.current ?? Date.now()
      setElapsed(Math.floor((Date.now() - startedAt) / 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [active])

  return elapsed
}

export function LeadsWorkspace({ initialQuery }: { initialQuery?: string }) {
  const [discoverState, discoverAction, discoverPending] = useActionState(discoverLeadsAction, null)
  const [saveState, saveAction, savePending] = useActionState(saveLeadsAction, null)
  useActionFeedback(discoverState)
  useActionFeedback(saveState)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const [searchQuery, setSearchQuery] = useState(initialQuery ?? "")
  const elapsed = useElapsedSeconds(discoverPending)

  const fillExample = (text: string) => {
    setSearchQuery(text)
    searchInputRef.current?.focus()
  }

  const stageLabel =
    [...SEARCH_STAGES].reverse().find((stage) => elapsed >= stage.afterSeconds)?.label ?? SEARCH_STAGES[0].label

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Find leads</CardTitle>
          <CardDescription>
            Describe who you&apos;re looking for in plain language. Powered by Claude&apos;s web search -
            not a paid business-data provider.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={discoverAction} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                ref={searchInputRef}
                name="search_query"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Describe the businesses you're looking for"
                placeholder="e.g. Find gyms in Harare that don't have a website"
                className="flex-1"
              />
              <Button type="submit" disabled={discoverPending} className="shrink-0 gap-1.5">
                <Search className="size-4" />
                {discoverPending ? "Searching..." : "Find leads"}
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {LEAD_SEARCH_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => fillExample(example)}
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {example}
                </button>
              ))}
            </div>

            <details className="group rounded-md border border-border p-3">
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground group-open:text-foreground">
                More options
              </summary>
              <div className="mt-3 flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="industry">Industry</Label>
                    <Input id="industry" name="industry" placeholder="e.g. Gyms" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="location">Location</Label>
                    <Input id="location" name="location" placeholder="e.g. Harare, Zimbabwe" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="business_type">Business type</Label>
                    <Input id="business_type" name="business_type" placeholder="e.g. Boutique fitness studio" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="count">Number to find (max 20)</Label>
                    {/* No `required` - a hidden-by-<details> invalid field would block native
                        constraint validation with no visible error. The server validates
                        count via discoveryCriteriaSchema and surfaces a clear error instead. */}
                    <Input id="count" name="count" type="number" min={1} max={20} defaultValue={10} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="website_required" className="size-4" />
                    Website required
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="contact_required" className="size-4" />
                    Contact information required
                  </label>
                </div>
              </div>
            </details>

            {discoverPending && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
                {stageLabel} ({elapsed}s)
              </p>
            )}

            {discoverState?.error && (
              <div className="flex flex-col gap-1">
                <p className="text-sm text-destructive">{discoverState.error}</p>
                <p className="text-xs text-muted-foreground">
                  Try different wording, broaden the location or industry, or pick one of the examples above.
                </p>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {discoverState?.candidates && discoverState.candidates.length > 0 && (
        <Card className={discoverPending ? "opacity-50" : undefined}>
          <CardHeader>
            <CardTitle className="text-base">
              {discoverState.candidates.length} business
              {discoverState.candidates.length === 1 ? "" : "es"} found - review before saving
            </CardTitle>
            <CardDescription>
              {discoverPending
                ? "A new search is running - wait for it to finish before saving these results."
                : "Nothing has been saved yet. Uncheck any that don't belong."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={saveAction} className="flex flex-col gap-4">
              <input type="hidden" name="candidates_json" value={JSON.stringify(discoverState.candidates)} />
              <fieldset disabled={discoverPending} className="flex flex-col gap-4">
                <ul className="flex flex-col divide-y divide-border">
                  {discoverState.candidates.map((candidate, index) => (
                    <li key={index} className="flex items-start gap-3 py-3">
                      <input
                        type="checkbox"
                        name="selected"
                        value={index}
                        defaultChecked
                        className="mt-1 size-4"
                        aria-label={`Save ${candidate.name}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{candidate.name}</p>
                          {candidate.confidence < 0.5 && <Badge variant="warning">Low confidence</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {[candidate.industry, candidate.location].filter(Boolean).join(" - ") || "No industry/location found"}
                        </p>
                        {candidate.description && <p className="mt-1 text-sm">{candidate.description}</p>}
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          {candidate.website && <span>{candidate.website}</span>}
                          {candidate.phone && <span>{candidate.phone}</span>}
                          {candidate.email && <span>{candidate.email}</span>}
                          {candidate.source_url && (
                            <a
                              href={candidate.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline"
                            >
                              Source
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                {saveState?.error && <p className="text-sm text-destructive">{saveState.error}</p>}
                <div>
                  <Button type="submit" disabled={savePending || discoverPending}>
                    {savePending ? "Saving..." : "Save selected"}
                  </Button>
                </div>
              </fieldset>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

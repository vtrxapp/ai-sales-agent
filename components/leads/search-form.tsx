"use client"

import { useRef, useState } from "react"
import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Disclosure, ErrorText } from "@/components/ui/page"
import { FormRow } from "@/components/ui/panel-form"
import { Textarea } from "@/components/ui/textarea"
import { LEAD_SEARCH_EXAMPLES } from "@/lib/lead-search-examples"
import { MAX_DISCOVERY_COUNT } from "@/lib/validations/business"

/** Who to look for, in the user's own words. Everything else is optional. */
export function SearchForm({
  initialQuery,
  error,
  starting,
  running,
  quiet,
  onSearch,
}: {
  initialQuery?: string
  error?: string
  starting: boolean
  /** A search is already under way: only one runs at a time. */
  running: boolean
  /** Something else on the page is the next thing to do. */
  quiet: boolean
  onSearch: (data: FormData) => void
}) {
  const [query, setQuery] = useState(initialQuery ?? "")
  const field = useRef<HTMLTextAreaElement>(null)

  return (
    <form
      className="rounded-card bg-card p-5 sm:p-6"
      onSubmit={(event) => {
        // Not `action=`: that would empty the options after every search.
        event.preventDefault()
        if (!starting && !running) onSearch(new FormData(event.currentTarget))
      }}
    >
      <Label htmlFor="search_query" className="text-heading">
        Who are you looking for?
      </Label>
      <Textarea
        ref={field}
        id="search_query"
        name="search_query"
        rows={2}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          // Enter searches, as in any search box. Shift and Enter starts a new line.
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          event.currentTarget.form?.requestSubmit()
        }}
        enterKeyHint="search"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "search-error" : undefined}
        placeholder="Gyms in Harare that take bookings by phone"
        className="mt-3 min-h-20 resize-none text-[1.0625rem]"
      />

      <p id="examples" className="mt-4 text-note text-quiet">
        Or start from an example
      </p>
      <ul aria-labelledby="examples" className="mt-2 flex flex-wrap gap-2">
        {LEAD_SEARCH_EXAMPLES.map((example) => (
          <li key={example}>
            <button
              type="button"
              onClick={() => {
                setQuery(example)
                field.current?.focus()
              }}
              className="min-h-11 rounded-full bg-tint px-4 py-2 text-left text-note font-medium hover:bg-ink/15"
            >
              {example}
            </button>
          </li>
        ))}
      </ul>

      <Disclosure title="More options" className="mt-3">
        <div className="grid gap-5 pt-2 sm:grid-cols-2">
          <FormRow>
            <Label htmlFor="industry">Industry</Label>
            <Input id="industry" name="industry" placeholder="Gyms" autoComplete="off" />
          </FormRow>
          <FormRow>
            <Label htmlFor="location">Place</Label>
            <Input id="location" name="location" placeholder="Harare, Zimbabwe" autoComplete="off" />
          </FormRow>
          <FormRow>
            <Label htmlFor="business_type">Type of business</Label>
            <Input id="business_type" name="business_type" placeholder="Small fitness studio" autoComplete="off" />
          </FormRow>
          <FormRow>
            <Label htmlFor="count">How many to find (up to {MAX_DISCOVERY_COUNT})</Label>
            {/* No min, max or required: the browser can't point at a field inside
                a closed section, so the server checks it and says what's wrong. */}
            <Input id="count" name="count" type="number" inputMode="numeric" defaultValue={5} />
          </FormRow>
        </div>
        <div className="mt-3 flex flex-col">
          <label className="flex min-h-11 items-center gap-3 text-body">
            <Checkbox name="website_required" />
            Only businesses with a website
          </label>
          <label className="flex min-h-11 items-center gap-3 text-body">
            <Checkbox name="contact_required" />
            Only businesses with contact details
          </label>
        </div>
      </Disclosure>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <Button
          type="submit"
          size="lg"
          variant={quiet ? "secondary" : "default"}
          loading={starting}
          disabled={running}
          className="shrink-0"
        >
          {!starting && <Search aria-hidden />}
          {starting ? "Starting" : running ? "Search running" : "Find leads"}
        </Button>
        <p className="text-note text-quiet">This uses paid AI and takes about a minute.</p>
      </div>
      <ErrorText id="search-error" className="mt-3">
        {error}
      </ErrorText>

      <Disclosure title="What does this cost?" className="mt-1">
        <div className="flex max-w-prose flex-col gap-2 text-body text-quiet">
          <p>
            Each search pays for a handful of web searches and page reads, then for one more AI step that builds the
            list. The exact charge is on your AI provider&apos;s billing page.
          </p>
          <p>What each step finds is saved as it finishes, so a problem in step 2 never means paying for step 1 again.</p>
          <p>
            Repeating the same search within 30 minutes shows the results you already have instead of paying twice.
          </p>
        </div>
      </Disclosure>
    </form>
  )
}

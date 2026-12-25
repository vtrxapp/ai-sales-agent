import Form from "next/form"
import Link from "next/link"
import { Building2, LayoutGrid, List } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { countBusinesses, listBusinesses, type BusinessListSort } from "@/lib/services/business-service"
import { Constants, type Enums } from "@/lib/types/database.types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/dashboard/empty-state"
import { ProspectsTable } from "@/components/prospects/prospects-table"
import { BoardView } from "@/components/prospects/board-view"
import { pipelineStatusLabel, leadClassificationLabel } from "@/lib/labels"
import { FilterPending } from "@/components/shell/nav-pending"
import { StepHint } from "@/components/dashboard/step-hint"

type SearchParams = {
  q?: string
  industry?: string
  location?: string
  status?: string
  classification?: string
  min_score?: string
  has_website?: string
  has_phone?: string
  has_whatsapp?: string
  has_email?: string
  has_opportunities?: string
  min_website_score?: string
  min_opportunity_score?: string
  opportunity_type?: string
  never_contacted?: string
  recently_audited?: string
  ready_for_outreach?: string
  has_sales_strategy?: string
  has_draft?: string
  needs_review?: string
  has_approved_draft?: string
  primary_opportunity_priority?: string
  min_personalization_score?: string
  sort?: string
  view?: string
  saved?: string
  duplicates?: string
}

const LOAD_AHEAD_MAX_BUSINESSES = 200

export default async function ProspectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const supabase = await createClient()

  const sort = (params.sort as BusinessListSort) || "discovered_desc"
  const status = Constants.public.Enums.pipeline_status.includes(params.status as Enums<"pipeline_status">)
    ? (params.status as Enums<"pipeline_status">)
    : undefined
  const classification = Constants.public.Enums.lead_classification.includes(
    params.classification as Enums<"lead_classification">
  )
    ? (params.classification as Enums<"lead_classification">)
    : undefined
  const opportunityType = Constants.public.Enums.opportunity_type.includes(
    params.opportunity_type as Enums<"opportunity_type">
  )
    ? (params.opportunity_type as Enums<"opportunity_type">)
    : undefined
  const primaryOpportunityPriority = Constants.public.Enums.opportunity_priority.includes(
    params.primary_opportunity_priority as Enums<"opportunity_priority">
  )
    ? (params.primary_opportunity_priority as Enums<"opportunity_priority">)
    : undefined
  // Repeated "q" params (?q=a&q=b) make Next.js resolve this to a string[]
  // at runtime despite the SearchParams type above saying string - guard
  // against that before it reaches matchesSearch's .trim().
  const q = Array.isArray(params.q) ? params.q[0] : params.q
  const [businesses, total] = await Promise.all([
    listBusinesses(
      supabase,
      {
        search: q || undefined,
        industry: params.industry || undefined,
        location: params.location || undefined,
        status,
        classification,
        minScore: params.min_score ? Number(params.min_score) : undefined,
        hasWebsite: params.has_website === "on",
        hasPhone: params.has_phone === "on",
        hasWhatsapp: params.has_whatsapp === "on",
        hasEmail: params.has_email === "on",
        hasOpportunities: params.has_opportunities === "on",
        minWebsiteScore: params.min_website_score ? Number(params.min_website_score) : undefined,
        minOpportunityScore: params.min_opportunity_score ? Number(params.min_opportunity_score) : undefined,
        opportunityType,
        neverContacted: params.never_contacted === "on",
        recentlyAudited: params.recently_audited === "on",
        readyForOutreach: params.ready_for_outreach === "on",
        hasSalesStrategy: params.has_sales_strategy === "on",
        hasOutreachDraft: params.has_draft === "on",
        needsReview: params.needs_review === "on",
        hasApprovedDraft: params.has_approved_draft === "on",
        primaryOpportunityPriority,
        minPersonalizationScore: params.min_personalization_score ? Number(params.min_personalization_score) : undefined,
      },
      sort
    ),
    countBusinesses(supabase),
  ])
  // Loading every filter ahead of the tap reads the whole list once per
  // filter: fine while it's short, too heavy once it grows.
  const loadAhead = total !== null && total <= LOAD_AHEAD_MAX_BUSINESSES ? true : undefined

  const hasAnyFilter = Object.entries(params).some(
    ([key, value]) => key !== "saved" && key !== "duplicates" && key !== "sort" && key !== "view" && !!value
  )

  const view = params.view === "board" ? "board" : "table"
  const viewHref = (nextView: "table" | "board") => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([key, value]) => key !== "view" && key !== "saved" && key !== "duplicates" && !!value) as [string, string][]
    )
    if (nextView === "board") query.set("view", "board")
    const qs = query.toString()
    return qs ? `/prospects?${qs}` : "/prospects"
  }

  const statusChipHref = (nextStatus: Enums<"pipeline_status"> | undefined) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(
        ([key, value]) => key !== "status" && key !== "saved" && key !== "duplicates" && !!value
      ) as [string, string][]
    )
    if (nextStatus) query.set("status", nextStatus)
    const qs = query.toString()
    return qs ? `/prospects?${qs}` : "/prospects"
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Prospects</h1>
          <p className="text-sm text-muted-foreground">
            Every business ZvikoLabz AI Sales has discovered, researched, or scored.
          </p>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex rounded-xl border border-border p-0.5">
            <Link
              href={viewHref("table")}
              prefetch={loadAhead}
              scroll={false}
              className={cn(
                "relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm",
                view === "table" ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="size-4" /> List
              <FilterPending />
            </Link>
            <Link
              href={viewHref("board")}
              prefetch={loadAhead}
              scroll={false}
              className={cn(
                "relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm",
                view === "board" ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="size-4" /> Board
              <FilterPending />
            </Link>
          </div>
          <Button asChild variant="outline">
            <Link href="/leads">Find leads</Link>
          </Button>
        </div>
      </div>

      <StepHint steps={[3, 4]}>
        Everyone you&apos;ve saved. Open a business to research it, check its website and score it, then set its stage
        (for example &quot;Good fit&quot;) so you know who to contact first.
      </StepHint>

      {params.saved && (
        <p className="rounded-container border border-border bg-card p-4 text-sm">
          Saved {params.saved} business{params.saved === "1" ? "" : "es"}
          {params.duplicates && Number(params.duplicates) > 0
            ? ` (${params.duplicates} matched an existing record and were updated instead of duplicated).`
            : "."}
        </p>
      )}

      <Card>
        <CardContent className="flex flex-col gap-4 pt-6">
          <Form action="/prospects" className="flex flex-col gap-4">
            {/* Applying/clearing filters is a plain GET submit, which would
                otherwise drop the view param and silently bounce the user
                back to the table. */}
            {view === "board" && <input type="hidden" name="view" value="board" />}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                name="q"
                placeholder="Search by name, industry, or location"
                defaultValue={q}
                className="flex-1"
              />
              <Button type="submit" size="sm" className="h-9 shrink-0">
                Search
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={statusChipHref(undefined)}
                prefetch={loadAhead}
                scroll={false}
                className={cn(
                  "relative rounded-full border border-border px-3 py-1.5 text-xs sm:py-1",
                  !params.status ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                All statuses
                <FilterPending />
              </Link>
              {Constants.public.Enums.pipeline_status.map((status) => (
                <Link
                  key={status}
                  href={statusChipHref(status)}
                  prefetch={loadAhead}
                  scroll={false}
                  className={cn(
                    "relative rounded-full border border-border px-3 py-1.5 text-xs sm:py-1",
                    params.status === status
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {pipelineStatusLabel(status)}
                  <FilterPending />
                </Link>
              ))}
            </div>

            <details className="group rounded-container border border-border p-4">
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground group-open:text-foreground">
                More filters
              </summary>
              <div className="mt-3 flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Input name="industry" placeholder="Industry" defaultValue={params.industry} />
                  <Input name="location" placeholder="Location" defaultValue={params.location} />
                  <Select name="status" defaultValue={params.status ?? ""}>
                    <option value="">Any status</option>
                    {Constants.public.Enums.pipeline_status.map((status) => (
                      <option key={status} value={status}>
                        {pipelineStatusLabel(status)}
                      </option>
                    ))}
                  </Select>
                  <Select name="classification" defaultValue={params.classification ?? ""}>
                    <option value="">Any priority</option>
                    {Constants.public.Enums.lead_classification.map((c) => (
                      <option key={c} value={c}>
                        {leadClassificationLabel(c)}
                      </option>
                    ))}
                  </Select>
                  <Input
                    name="min_score"
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Min lead score"
                    defaultValue={params.min_score}
                  />
                  <Input
                    name="min_website_score"
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Min website score"
                    defaultValue={params.min_website_score}
                  />
                  <Input
                    name="min_opportunity_score"
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Min opportunity score"
                    defaultValue={params.min_opportunity_score}
                  />
                  <Select name="opportunity_type" defaultValue={params.opportunity_type ?? ""}>
                    <option value="">Any opportunity type</option>
                    {Constants.public.Enums.opportunity_type.map((type) => (
                      <option key={type} value={type}>
                        {type.replace(/_/g, " ")}
                      </option>
                    ))}
                  </Select>
                  <Select name="primary_opportunity_priority" defaultValue={params.primary_opportunity_priority ?? ""}>
                    <option value="">Any primary opportunity priority</option>
                    {Constants.public.Enums.opportunity_priority.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </Select>
                  <Input
                    name="min_personalization_score"
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Min personalization score"
                    defaultValue={params.min_personalization_score}
                  />
                  <Select name="sort" defaultValue={sort}>
                    <option value="discovered_desc">Recently discovered</option>
                    <option value="researched_desc">Recently researched</option>
                    <option value="score_desc">Highest lead score</option>
                    <option value="website_score_desc">Highest website score</option>
                    <option value="opportunity_score_desc">Highest opportunity score</option>
                    <option value="opportunities_desc">Most opportunities</option>
                    <option value="status">Status</option>
                  </Select>
                </div>
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <Checkbox name="has_website" defaultChecked={params.has_website === "on"} />
                    Has website
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="has_phone" defaultChecked={params.has_phone === "on"} />
                    Has phone
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="has_whatsapp" defaultChecked={params.has_whatsapp === "on"} />
                    Has WhatsApp
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="has_email" defaultChecked={params.has_email === "on"} />
                    Has email
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="has_opportunities" defaultChecked={params.has_opportunities === "on"} />
                    Has opportunities
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="never_contacted" defaultChecked={params.never_contacted === "on"} />
                    Never contacted
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="recently_audited" defaultChecked={params.recently_audited === "on"} />
                    Recently audited (30d)
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="ready_for_outreach" defaultChecked={params.ready_for_outreach === "on"} />
                    Ready for outreach
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="has_sales_strategy" defaultChecked={params.has_sales_strategy === "on"} />
                    Has sales strategy
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="has_draft" defaultChecked={params.has_draft === "on"} />
                    Has draft
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="needs_review" defaultChecked={params.needs_review === "on"} />
                    Needs review
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox name="has_approved_draft" defaultChecked={params.has_approved_draft === "on"} />
                    Approved
                  </label>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm">
                    Apply filters
                  </Button>
                  {hasAnyFilter && (
                    <Button asChild size="sm" variant="ghost">
                      <Link href={view === "board" ? "/prospects?view=board" : "/prospects"}>Clear all</Link>
                    </Button>
                  )}
                </div>
              </div>
            </details>
          </Form>
        </CardContent>
      </Card>

      {businesses.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={hasAnyFilter ? "No prospects match these filters" : "No prospects yet"}
          description={
            hasAnyFilter
              ? "Try clearing or broadening your filters."
              : "Find leads to start building your prospect database."
          }
          action={
            !hasAnyFilter ? (
              <Button asChild size="sm">
                <Link href="/leads">Find leads</Link>
              </Button>
            ) : undefined
          }
        />
      ) : view === "board" ? (
        <BoardView businesses={businesses} />
      ) : (
        <ProspectsTable businesses={businesses} />
      )}
    </div>
  )
}

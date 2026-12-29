import {
  leadClassificationLabel,
  OPPORTUNITY_TYPE_LABELS,
  pipelineStatusLabel,
  plural,
  PRIORITY_LABELS,
} from "@/lib/labels"
import { readProspectView } from "@/lib/prospect-view"
import type { BusinessListFilters, BusinessListSort } from "@/lib/services/business-service"
import { Constants, type Enums } from "@/lib/types/database.types"

// Everything the Prospects address can say, in one place: the page reads it to
// choose the businesses, the filter panel to draw its fields, and the chips to
// say what is switched on. Names in the address never change: people have
// bookmarks, and Overview links to them.

export const SORTS: Record<BusinessListSort, { label: string; words: string }> = {
  discovered_desc: { label: "Newest first", words: "newest first" },
  researched_desc: { label: "Most recently researched first", words: "most recently researched first" },
  score_desc: { label: "Highest lead score first", words: "highest lead score first" },
  website_score_desc: { label: "Highest website score first", words: "highest website score first" },
  opportunity_score_desc: { label: "Highest opportunity score first", words: "highest opportunity score first" },
  opportunities_desc: { label: "Most opportunities first", words: "most opportunities first" },
  status: { label: "By stage, from New to Lost", words: "by stage" },
}
export const DEFAULT_SORT: BusinessListSort = "discovered_desc"

type Field =
  | { name: string; label: string; kind: "text"; chip: (value: string) => string }
  | { name: string; label: string; kind: "score"; chip: (value: string) => string }
  | { name: string; label: string; kind: "choice"; any: string; options: Record<string, string>; chip: (value: string) => string }
  | { name: string; label: string; kind: "yes"; chip: () => string }

const text = (name: string, label: string): Field => ({ name, label, kind: "text", chip: (value) => `${label}: ${value}` })
const score = (name: string, label: string): Field => ({
  name,
  label,
  kind: "score",
  chip: (value) => `${label} ${value} or more`,
})
const yes = (name: string, label: string): Field => ({ name, label, kind: "yes", chip: () => label })

const classifications = Object.fromEntries(
  Constants.public.Enums.lead_classification.map((value) => [value, leadClassificationLabel(value)])
)

/** The filter panel, in its four groups. */
export const FILTER_GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: "About the business",
    fields: [
      text("industry", "Industry"),
      text("location", "Place"),
      yes("has_opportunities", "Has opportunities"),
      {
        name: "opportunity_type",
        label: "Kind of opportunity",
        kind: "choice",
        any: "Any kind",
        options: OPPORTUNITY_TYPE_LABELS,
        chip: (value) => OPPORTUNITY_TYPE_LABELS[value as Enums<"opportunity_type">],
      },
      {
        name: "primary_opportunity_priority",
        label: "Main opportunity",
        kind: "choice",
        any: "Any priority",
        options: PRIORITY_LABELS,
        chip: (value) => `Main opportunity: ${PRIORITY_LABELS[value as Enums<"opportunity_priority">].toLowerCase()}`,
      },
      yes("recently_audited", "Website checked in the last 30 days"),
    ],
  },
  {
    title: "Scores",
    fields: [
      {
        name: "classification",
        label: "Lead priority",
        kind: "choice",
        any: "Any priority",
        options: classifications,
        chip: (value) => classifications[value],
      },
      score("min_score", "Lead score"),
      score("min_website_score", "Website score"),
      score("min_opportunity_score", "Opportunity score"),
      score("min_personalization_score", "Message score"),
    ],
  },
  {
    title: "Contact details",
    fields: [
      yes("has_website", "Has a website"),
      yes("has_phone", "Has a phone number"),
      yes("has_whatsapp", "Is on WhatsApp"),
      yes("has_email", "Has an email address"),
    ],
  },
  {
    title: "Outreach",
    fields: [
      yes("never_contacted", "Not contacted yet (still New)"),
      yes("has_sales_strategy", "Has a sales plan"),
      yes("ready_for_outreach", "Has a plan and a way to reach them"),
      yes("has_draft", "Has a message"),
      yes("needs_review", "Message needs fixing"),
      yes("awaiting_approval", "Message waiting for approval"),
      yes("has_approved_draft", "Message approved, not sent"),
    ],
  },
]
const FIELDS = FILTER_GROUPS.flatMap((group) => group.fields)

/** The value a filter has in the address, or null when it is off or makes no sense. */
export function filterValue(params: URLSearchParams, field: Field): string | null {
  const value = params.get(field.name)?.trim()
  if (!value) return null
  if (field.kind === "yes") return value === "on" ? value : null
  if (field.kind === "choice") return Object.hasOwn(field.options, value) ? value : null
  if (field.kind === "score") return Number.isFinite(Number(value)) ? value : null
  return value
}

/** What is switched on in the filter panel, in words, for the count and the chips. */
export function activeFilters(params: URLSearchParams): { name: string; label: string }[] {
  return FIELDS.flatMap((field) => {
    const value = filterValue(params, field)
    return value === null ? [] : [{ name: field.name, label: field.chip(value) }]
  })
}

export function readSort(params: URLSearchParams): BusinessListSort {
  const sort = params.get("sort")
  return sort && Object.hasOwn(SORTS, sort) ? (sort as BusinessListSort) : DEFAULT_SORT
}

/** The address as the list of businesses understands it. The stage is applied in the browser. */
export function readBusinessFilters(params: URLSearchParams): BusinessListFilters {
  const values = new Map(FIELDS.map((field) => [field.name, filterValue(params, field) ?? undefined]))
  const number = (name: string) => (values.get(name) === undefined ? undefined : Number(values.get(name)))
  const on = (name: string) => values.get(name) === "on"
  return {
    search: params.get("q")?.trim() || undefined,
    industry: values.get("industry"),
    location: values.get("location"),
    classification: values.get("classification") as Enums<"lead_classification"> | undefined,
    minScore: number("min_score"),
    hasWebsite: on("has_website"),
    hasPhone: on("has_phone"),
    hasWhatsapp: on("has_whatsapp"),
    hasEmail: on("has_email"),
    hasOpportunities: on("has_opportunities"),
    minWebsiteScore: number("min_website_score"),
    minOpportunityScore: number("min_opportunity_score"),
    opportunityType: values.get("opportunity_type") as Enums<"opportunity_type"> | undefined,
    neverContacted: on("never_contacted"),
    recentlyAudited: on("recently_audited"),
    readyForOutreach: on("ready_for_outreach"),
    hasSalesStrategy: on("has_sales_strategy"),
    hasOutreachDraft: on("has_draft"),
    needsReview: on("needs_review"),
    awaitingApproval: on("awaiting_approval"),
    hasApprovedDraft: on("has_approved_draft"),
    primaryOpportunityPriority: values.get("primary_opportunity_priority") as Enums<"opportunity_priority"> | undefined,
    minPersonalizationScore: number("min_personalization_score"),
  }
}

/** The Prospects address for a filled-in panel or search box, keeping what that form doesn't show. */
export function applyForm(params: URLSearchParams, form: FormData, names: readonly string[]): string {
  const next = new URLSearchParams([...params].filter(([name, value]) => value !== "" && !names.includes(name)))
  next.delete("saved")
  next.delete("duplicates")
  for (const name of names) {
    const value = form.get(name)
    if (typeof value === "string" && value.trim() && !(name === "sort" && value === DEFAULT_SORT)) {
      next.set(name, value.trim())
    }
  }
  const query = next.toString()
  return query ? `/prospects?${query}` : "/prospects"
}

export const PANEL_NAMES = [...FIELDS.map((field) => field.name), "sort"]

/** "12 businesses, good fit, highest lead score first". */
export function describeList(count: number, params: URLSearchParams, stage = readProspectView(params).status): string {
  return [
    plural(count, "business", "businesses"),
    stage && pipelineStatusLabel(stage).toLowerCase(),
    SORTS[readSort(params)].words,
  ]
    .filter(Boolean)
    .join(", ")
}

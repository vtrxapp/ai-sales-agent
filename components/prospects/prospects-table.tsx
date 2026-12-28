"use client"

import Link from "next/link"
import { useActionState, useState } from "react"
import { ChevronRight } from "lucide-react"

import {
  bulkResearchAction,
  bulkScoreAction,
  bulkUpdateStatusAction,
} from "@/app/actions/businesses"
import type { BusinessListItem } from "@/lib/services/business-service"
import { Constants, type Enums } from "@/lib/types/database.types"
import { useActionFeedback } from "@/lib/hooks/use-action-feedback"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { pipelineStatusLabel, leadClassificationLabel } from "@/lib/labels"
import { harareDate } from "@/lib/dates"

const MAX_BULK_AI_OPS = 10

function classificationVariant(
  classification: Enums<"lead_classification"> | null | undefined
): "default" | "success" | "warning" | "secondary" {
  switch (classification) {
    case "EXCEPTIONAL":
    case "HIGH":
      return "success"
    case "MEDIUM":
      return "warning"
    default:
      return "secondary"
  }
}

export function ProspectsTable({ businesses }: { businesses: BusinessListItem[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [researchState, researchAction, researchPending] = useActionState(bulkResearchAction, null)
  const [scoreState, scoreAction, scorePending] = useActionState(bulkScoreAction, null)
  const [statusState, statusAction, statusPending] = useActionState(bulkUpdateStatusAction, null)
  useActionFeedback(researchState)
  useActionFeedback(scoreState)
  useActionFeedback(statusState)

  // businesses changes whenever a filter/status-chip link navigates to a
  // new URL, without remounting this component - drop selections for rows
  // that are no longer in view so the displayed count and the bulk-action
  // form submission never diverge. Adjusted during render (React's
  // recommended pattern for this), not in an effect.
  const [prevBusinesses, setPrevBusinesses] = useState(businesses)
  if (businesses !== prevBusinesses) {
    setPrevBusinesses(businesses)
    const visibleIds = new Set(businesses.map((b) => b.id))
    setSelected((prev) => {
      const next = new Set([...prev].filter((id) => visibleIds.has(id)))
      return next.size === prev.size ? prev : next
    })
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelected((prev) => (prev.size === businesses.length ? new Set() : new Set(businesses.map((b) => b.id))))
  }

  const bulkPending = researchPending || scorePending || statusPending
  const overAiCap = selected.size > MAX_BULK_AI_OPS

  return (
    <form className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-container border border-border bg-card p-3">
        <span className="text-sm font-medium">{selected.size} selected</span>
        <Button
          type="submit"
          formAction={researchAction}
          size="sm"
          variant="outline"
          disabled={selected.size === 0 || overAiCap || bulkPending}
        >
          {researchPending ? "Researching..." : "Bulk research"}
        </Button>
        <Button
          type="submit"
          formAction={scoreAction}
          size="sm"
          variant="outline"
          disabled={selected.size === 0 || overAiCap || bulkPending}
        >
          {scorePending ? "Scoring..." : "Bulk score"}
        </Button>
        <div className="flex items-center gap-2">
          <Select name="status" defaultValue="" className="h-8 text-xs" disabled={selected.size === 0}>
            <option value="" disabled>
              Set status to...
            </option>
            {Constants.public.Enums.pipeline_status.map((status) => (
              <option key={status} value={status}>
                {pipelineStatusLabel(status)}
              </option>
            ))}
          </Select>
          <Button
            type="submit"
            formAction={statusAction}
            size="sm"
            variant="outline"
            disabled={selected.size === 0 || bulkPending}
          >
            {statusPending ? "Updating..." : "Apply"}
          </Button>
        </div>
        {overAiCap && (
          <span className="text-xs text-warning">
            Select {MAX_BULK_AI_OPS} or fewer for bulk research/score.
          </span>
        )}
      </div>

      {researchState?.error && <p className="text-sm text-destructive">{researchState.error}</p>}
      {researchState?.summary && <p className="text-sm text-muted-foreground">{researchState.summary}</p>}
      {scoreState?.error && <p className="text-sm text-destructive">{scoreState.error}</p>}
      {scoreState?.summary && <p className="text-sm text-muted-foreground">{scoreState.summary}</p>}
      {statusState?.error && <p className="text-sm text-destructive">{statusState.error}</p>}
      {statusState?.summary && <p className="text-sm text-muted-foreground">{statusState.summary}</p>}

      {/* Phones: one card per business instead of a 12-column table. These
          checkboxes have no name because the table's (hidden here, same
          selection) are the ones submitted with the form. */}
      <div className="flex flex-col gap-3 md:hidden">
        <label className="flex items-center gap-3 px-3 text-sm text-muted-foreground">
          <Checkbox
            checked={selected.size === businesses.length && businesses.length > 0}
            onCheckedChange={toggleAll}
          />
          Select all
        </label>
        <ul className="flex flex-col gap-3">
          {businesses.map((business) => (
            <li key={business.id} className="flex items-start gap-3 rounded-container border border-border bg-card p-3">
              <Checkbox
                checked={selected.has(business.id)}
                onCheckedChange={() => toggle(business.id)}
                aria-label={`Select ${business.name}`}
                className="mt-0.5"
              />
              <Link href={`/prospects/${business.id}`} className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="font-medium">{business.name}</span>
                <span className="text-xs text-muted-foreground">
                  {[business.industry, business.city ?? business.location].filter(Boolean).join(" · ") ||
                    "No details yet"}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  <Badge variant="outline">{pipelineStatusLabel(business.pipeline_status)}</Badge>
                  {business.lead_score ? (
                    <Badge variant={classificationVariant(business.lead_score.classification)}>
                      {leadClassificationLabel(business.lead_score.classification)} {business.lead_score.total_score}/100
                    </Badge>
                  ) : (
                    <Badge variant="secondary">Not scored</Badge>
                  )}
                  {business.has_approved_draft && <Badge variant="success">Draft approved</Badge>}
                  {business.needs_review && <Badge variant="warning">Draft needs review</Badge>}
                </span>
              </Link>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 self-center text-muted-foreground" />
            </li>
          ))}
        </ul>
      </div>

      <div className="hidden overflow-hidden rounded-container border border-border bg-card px-2 shadow-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8">
                <Checkbox
                  checked={selected.size === businesses.length && businesses.length > 0}
                  onCheckedChange={toggleAll}
                  aria-label="Select all"
                />
              </TableHead>
              <TableHead>Business</TableHead>
              <TableHead>Industry</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Lead score</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Website</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Opportunities</TableHead>
              <TableHead>Outreach</TableHead>
              <TableHead>Last researched</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {businesses.map((business) => (
              <TableRow key={business.id}>
                <TableCell>
                  <Checkbox
                    name="business_ids"
                    value={business.id}
                    checked={selected.has(business.id)}
                    onCheckedChange={() => toggle(business.id)}
                    aria-label={`Select ${business.name}`}
                  />
                </TableCell>
                <TableCell>
                  <Link href={`/prospects/${business.id}`} className="font-medium hover:underline">
                    {business.name}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{business.industry ?? "-"}</TableCell>
                <TableCell className="text-muted-foreground">
                  {business.city ?? business.location ?? "-"}
                </TableCell>
                <TableCell>{business.lead_score ? `${business.lead_score.total_score}/100` : "-"}</TableCell>
                <TableCell>
                  {business.lead_score ? (
                    <Badge variant={classificationVariant(business.lead_score.classification)}>
                      {leadClassificationLabel(business.lead_score.classification)}
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground">Not scored</span>
                  )}
                </TableCell>
                <TableCell>
                  {business.latest_audit?.overall_score !== null && business.latest_audit?.overall_score !== undefined ? (
                    `${business.latest_audit.overall_score}/100`
                  ) : business.latest_audit ? (
                    <span className="text-muted-foreground">{business.latest_audit.audit_status}</span>
                  ) : (
                    <span className="text-muted-foreground">Not audited</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{pipelineStatusLabel(business.pipeline_status)}</Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  <div className="flex flex-col gap-0.5">
                    {business.website && <span>Website</span>}
                    {business.phone && <span>Phone</span>}
                    {business.email && <span>Email</span>}
                    {business.whatsapp_status === "AVAILABLE" && <span>WhatsApp</span>}
                    {!business.website && !business.phone && !business.email && "None found"}
                  </div>
                </TableCell>
                <TableCell>
                  {business.opportunity_count > 0 ? (
                    <span>
                      {business.opportunity_count}
                      {business.top_opportunity_score !== null ? ` (top ${business.top_opportunity_score}/100)` : ""}
                    </span>
                  ) : (
                    0
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {business.has_approved_draft && <Badge variant="success">Approved</Badge>}
                    {business.needs_review && <Badge variant="warning">Needs review</Badge>}
                    {!business.has_approved_draft && !business.needs_review && business.has_outreach_draft && (
                      <Badge variant="secondary">Drafted</Badge>
                    )}
                    {!business.has_outreach_draft && business.has_active_sales_strategy && (
                      <Badge variant="outline">Strategy only</Badge>
                    )}
                    {!business.has_active_sales_strategy && !business.has_outreach_draft && (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {business.last_researched_at
                    ? harareDate(business.last_researched_at)
                    : "Never"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </form>
  )
}

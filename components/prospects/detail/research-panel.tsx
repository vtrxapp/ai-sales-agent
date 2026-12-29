import { AddOpportunityForm } from "@/components/prospects/add-opportunity-form"
import { Finding, Findings } from "@/components/prospects/detail/finding"
import { OpportunityStatusControl } from "@/components/prospects/opportunity-status-control"
import { StatusChip } from "@/components/ui/badge"
import { Disclosure, Empty, Fact, ScoreBar, Section } from "@/components/ui/page"
import { harareDate, harareDateTime } from "@/lib/dates"
import {
  COMPLEXITY_LABELS,
  leadClassificationLabel,
  OPPORTUNITY_TYPE_LABELS,
  PRIORITY_LABELS,
  statusOf,
} from "@/lib/labels"
import type { BusinessDetail } from "@/lib/services/business-service"
import type { Tables } from "@/lib/types/database.types"

const LEAD_SCORE_PARTS = [
  { key: "industry_fit_score", max: 20, label: "Right kind of business", reason: "industry_fit" },
  { key: "digital_problems_score", max: 20, label: "Problems online", reason: "digital_problems" },
  { key: "missing_functionality_score", max: 20, label: "Things they're missing", reason: "missing_functionality" },
  { key: "business_potential_score", max: 15, label: "Size of the chance", reason: "business_potential" },
  { key: "contactability_score", max: 10, label: "Easy to reach", reason: "contactability" },
  { key: "growth_potential_score", max: 10, label: "Room to grow", reason: "growth_potential" },
  { key: "other_score", max: 5, label: "Anything else", reason: "other" },
] as const

const OPPORTUNITY_SCORE_PARTS = [
  { key: "business_impact_score", max: 25, label: "Difference it would make", reason: "business_impact" },
  { key: "evidence_strength_score", max: 20, label: "How sure we are", reason: "evidence_strength" },
  { key: "customer_need_score", max: 15, label: "How much customers need it", reason: "customer_need" },
  { key: "commercial_fit_score", max: 15, label: "How well it suits you", reason: "commercial_fit" },
  { key: "urgency_score", max: 10, label: "How soon it matters", reason: "urgency" },
  { key: "feasibility_score", max: 15, label: "How easy it is to do", reason: "feasibility" },
] as const

const WEBSITE_PARTS = [
  { key: "technical_score", label: "Works properly" },
  { key: "mobile_score", label: "On a phone" },
  { key: "ux_score", label: "Easy to use" },
  { key: "accessibility_score", label: "Usable by everyone" },
  { key: "seo_score", label: "Found in search (SEO)" },
  { key: "content_score", label: "Words and pictures" },
  { key: "conversion_score", label: "Turns visitors into customers" },
  { key: "functionality_score", label: "Useful features" },
] as const

type Reasons = Record<string, string> | null
type Observed = { category: string; issue: string; evidence?: string; source_url?: string }
type Inferred = { category: string; issue: string; basis?: string }
type Strength = { category: string; strength: string; evidence?: string }
type Advice = { category: string; recommendation: string; rationale?: string }

export function ResearchPanel({ business }: { business: BusinessDetail }) {
  const byScore = [...business.opportunities].sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
  const open = byScore.filter((o) => o.status !== "REJECTED" && o.status !== "CLOSED")
  const closed = byScore.filter((o) => o.status === "REJECTED" || o.status === "CLOSED")

  return (
    <>
      <Section
        title="Opportunities"
        id="opportunities"
        note={byScore.length > 0 ? "Ways you could help them, best first" : undefined}
        action={<AddOpportunityForm businessId={business.id} />}
      >
        {byScore.length === 0 ? (
          <Empty hint="Research and the website check look for these. You can also add one yourself.">
            No opportunities yet
          </Empty>
        ) : (
          <>
            <ul className="divide-y divide-hairline">
              {open.map((opportunity) => (
                <Opportunity key={opportunity.id} businessId={business.id} opportunity={opportunity} />
              ))}
            </ul>
            {open.length === 0 && <p className="text-body text-quiet">Every opportunity is rejected or closed.</p>}
            {closed.length > 0 && (
              <Disclosure title={`Rejected or closed (${closed.length})`}>
                <ul className="divide-y divide-hairline">
                  {closed.map((opportunity) => (
                    <Opportunity key={opportunity.id} businessId={business.id} opportunity={opportunity} />
                  ))}
                </ul>
              </Disclosure>
            )}
          </>
        )}
      </Section>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <WebsiteCheck business={business} />
        <LeadScore score={business.lead_score} />
      </div>
      <ResearchSummary business={business} />
    </>
  )
}

function Opportunity({ businessId, opportunity }: { businessId: string; opportunity: Tables<"opportunities"> }) {
  const reasons = opportunity.score_reasoning as Reasons
  const facts = [
    OPPORTUNITY_TYPE_LABELS[opportunity.opportunity_type],
    PRIORITY_LABELS[opportunity.priority].toLowerCase(),
    opportunity.estimated_complexity && COMPLEXITY_LABELS[opportunity.estimated_complexity].toLowerCase(),
    opportunity.times_detected > 1 && `found ${opportunity.times_detected} times`,
  ].filter(Boolean)
  return (
    <li className="py-5 first:pt-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-row font-semibold break-words">{opportunity.title}</h3>
          <p className="mt-0.5 text-note text-quiet">{facts.join(", ")}</p>
        </div>
        {opportunity.score !== null && (
          <p className="shrink-0 text-right text-note text-quiet">
            <span className="block text-panel leading-none font-semibold text-ink tabular-nums">{opportunity.score}</span>
            of 100
          </p>
        )}
      </div>
      <dl className="mt-3 grid gap-4 lg:grid-cols-3">
        {opportunity.evidence && <Fact label="What was found">{opportunity.evidence}</Fact>}
        {opportunity.recommended_service && <Fact label="What to offer">{opportunity.recommended_service}</Fact>}
        {opportunity.expected_benefit && <Fact label="What they'd gain">{opportunity.expected_benefit}</Fact>}
      </dl>
      {(opportunity.problem || opportunity.proposed_solution || opportunity.score !== null) && (
        <Disclosure title="More about this" className="mt-1">
          <dl className="grid gap-4 lg:grid-cols-2">
            {opportunity.problem && <Fact label="The problem">{opportunity.problem}</Fact>}
            {opportunity.proposed_solution && <Fact label="How to solve it">{opportunity.proposed_solution}</Fact>}
          </dl>
          {opportunity.score !== null && (
            <>
              <h4 className="mt-5 text-body font-semibold">Opportunity score, {opportunity.score} of 100</h4>
              <div className="mt-3 grid gap-x-8 gap-y-4 lg:grid-cols-2">
                {OPPORTUNITY_SCORE_PARTS.map((part) => (
                  <ScoreBar
                    key={part.key}
                    label={part.label}
                    value={opportunity[part.key]}
                    max={part.max}
                    reason={reasons?.[part.reason]}
                  />
                ))}
              </div>
            </>
          )}
        </Disclosure>
      )}
      <div className="mt-2">
        <OpportunityStatusControl
          businessId={businessId}
          opportunityId={opportunity.id}
          currentStatus={opportunity.status}
        />
      </div>
    </li>
  )
}

function WebsiteCheck({ business }: { business: BusinessDetail }) {
  const latest = business.audits[0] ?? null
  const earlier = business.audits.slice(1)
  if (!latest) {
    return (
      <Section title="Website check" id="website-check">
        <Empty
          hint={
            business.website
              ? "It looks at how the website works, reads and feels on a phone."
              : "They have no website on file. That may be the opportunity."
          }
        >
          Not checked yet
        </Empty>
      </Section>
    )
  }
  const observed = latest.observed_issues as Observed[]
  const inferred = latest.inferred_issues as Inferred[]
  const strengths = latest.strengths as Strength[]
  const advice = latest.recommendations as Advice[]
  const website = latest.website_url ?? business.website
  const done = latest.audit_status === "COMPLETED"

  return (
    <Section
      title={done ? `Website score, ${latest.overall_score} of 100` : "Website check"}
      id="website-check"
      note={`${done ? "Checked" : "Last tried"} ${harareDateTime(latest.audited_at)}`}
      action={done ? undefined : <StatusChip status={statusOf("websiteCheck", latest.audit_status)} />}
    >
      {done ? (
        <>
          <div className="flex flex-col gap-4">
            {WEBSITE_PARTS.map((part) => (
              <ScoreBar key={part.key} label={part.label} value={latest[part.key]} max={100} />
            ))}
          </div>
          <div className="mt-4 flex flex-col">
            {observed.length + inferred.length > 0 && (
              <Disclosure title={`What's wrong (${observed.length + inferred.length})`} open>
                <ul className="divide-y divide-hairline">
                  {observed.map((item, index) => (
                    <Finding
                      key={index}
                      topic={item.category}
                      detail={item.evidence}
                      sourceUrl={item.source_url ?? website}
                      website={website}
                    >
                      {item.issue}
                    </Finding>
                  ))}
                  {inferred.map((item, index) => (
                    <Finding key={`g${index}`} topic={item.category} guess={item.basis ?? ""}>
                      {item.issue}
                    </Finding>
                  ))}
                </ul>
              </Disclosure>
            )}
            {strengths.length > 0 && (
              <Disclosure title={`What's good (${strengths.length})`}>
                <ul className="divide-y divide-hairline">
                  {strengths.map((item, index) => (
                    <Finding key={index} topic={item.category} detail={item.evidence}>
                      {item.strength}
                    </Finding>
                  ))}
                </ul>
              </Disclosure>
            )}
            {advice.length > 0 && (
              <Disclosure title={`What would help (${advice.length})`}>
                <ul className="divide-y divide-hairline">
                  {advice.map((item, index) => (
                    <Finding key={index} topic={item.category} because={item.rationale}>
                      {item.recommendation}
                    </Finding>
                  ))}
                </ul>
              </Disclosure>
            )}
          </div>
        </>
      ) : (
        <p className="text-body">{latest.access_notes ?? "The website couldn't be checked. You can try again."}</p>
      )}
      {earlier.length > 0 && (
        <Disclosure title={`Earlier checks (${earlier.length})`}>
          <ul className="divide-y divide-hairline text-body">
            {earlier.map((audit) => (
              <li key={audit.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span>{harareDateTime(audit.audited_at)}</span>
                <span className="text-quiet">
                  {audit.overall_score !== null
                    ? `${audit.overall_score} of 100`
                    : statusOf("websiteCheck", audit.audit_status).label}
                </span>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}
    </Section>
  )
}

function LeadScore({ score }: { score: BusinessDetail["lead_score"] }) {
  if (!score) {
    return (
      <Section title="Lead score" id="lead-score">
        <Empty hint="A score out of 100 for how promising they are, with the reasons.">Not scored yet</Empty>
      </Section>
    )
  }
  const reasons = score.reasoning as Reasons
  return (
    <Section
      title={`Lead score, ${score.total_score} of 100`}
      id="lead-score"
      note={`${leadClassificationLabel(score.classification)}. Scored ${harareDate(score.scored_at)}, ${sure(score.confidence)}.`}
    >
      <div className="flex flex-col gap-4">
        {LEAD_SCORE_PARTS.map((part) => (
          <ScoreBar
            key={part.key}
            label={part.label}
            value={score[part.key]}
            max={part.max}
            reason={reasons?.[part.reason]}
          />
        ))}
      </div>
    </Section>
  )
}

function ResearchSummary({ business }: { business: BusinessDetail }) {
  const latest = business.research_notes[0] ?? null
  if (!latest) {
    return (
      <Section title="Research" id="research-summary">
        <Empty hint="Research reads their website and what others say about them.">Not researched yet</Empty>
      </Section>
    )
  }
  const seen = latest.observations as { fact: string; source_url?: string }[]
  const guesses = latest.inferences as { inference: string; basis?: string }[]
  const advice = latest.recommendations as { recommendation: string; rationale?: string }[]
  return (
    <Section
      title="Research"
      id="research-summary"
      note={`${harareDateTime(latest.researched_at)}${
        business.research_notes.length > 1 ? `. The latest of ${business.research_notes.length}.` : ""
      }`}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Findings title="What was seen" count={seen.length}>
          {seen.map((item, index) => (
            <Finding key={index} sourceUrl={item.source_url} website={business.website}>
              {item.fact}
            </Finding>
          ))}
        </Findings>
        <Findings title="What it probably means" count={guesses.length}>
          {guesses.map((item, index) => (
            <Finding key={index} guess={item.basis ?? ""}>
              {item.inference}
            </Finding>
          ))}
        </Findings>
        <Findings title="What to suggest" count={advice.length}>
          {advice.map((item, index) => (
            <Finding key={index} because={item.rationale}>
              {item.recommendation}
            </Finding>
          ))}
        </Findings>
      </div>
      {seen.length + guesses.length + advice.length === 0 && (
        <p className="text-body text-quiet">The research found nothing useful.</p>
      )}
    </Section>
  )
}

/** How sure the AI said it was, in words with the figure. */
export function sure(confidence: number | null): string {
  return confidence === null ? "sureness not known" : `${Math.round(confidence * 100)}% sure`
}

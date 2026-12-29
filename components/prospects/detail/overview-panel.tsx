import Link from "next/link"

import { AddContactForm } from "@/components/prospects/add-contact-form"
import { Empty, Fact, Section } from "@/components/ui/page"
import { harareDate } from "@/lib/dates"
import { humanize, PRIORITY_LABELS, VERIFICATION_LABELS, WHATSAPP_LABELS } from "@/lib/labels"
import type { BusinessDetail } from "@/lib/services/business-service"
import type { Tables } from "@/lib/types/database.types"
import { webHost } from "@/lib/web-address"

type OnlinePresence = {
  has_website?: boolean
  has_online_booking?: boolean
  has_ecommerce?: boolean
  has_customer_portal?: boolean
  has_mobile_app?: boolean
  has_online_forms?: boolean
  social_platforms?: string[]
  notes?: string | null
}

const ONLINE = [
  { key: "has_website", label: "Website" },
  { key: "has_online_booking", label: "Online booking" },
  { key: "has_ecommerce", label: "Online shop" },
  { key: "has_customer_portal", label: "Customer portal" },
  { key: "has_mobile_app", label: "Mobile app" },
  { key: "has_online_forms", label: "Online forms" },
] as const

const SOURCES: Record<string, string> = { ai_web_search: "Lead search", manual: "Added by hand" }

const link = "font-medium text-link underline underline-offset-2 hover:text-link-hover"

export function OverviewPanel({
  business,
  topOpportunity,
}: {
  business: BusinessDetail
  topOpportunity: Tables<"opportunities"> | null
}) {
  const research = business.research_notes[0] ?? null
  const online = (research?.digital_presence ?? {}) as OnlinePresence
  const site = webHost(business.website)
  const source = webHost(business.source_url)

  return (
    <>
      <Section title="Why this business" id="why">
        {topOpportunity ? (
          <>
            <p className="text-panel font-semibold break-words">{topOpportunity.title}</p>
            <p className="mt-1 text-body text-quiet">
              {PRIORITY_LABELS[topOpportunity.priority]}
              {topOpportunity.score !== null && `, opportunity score ${topOpportunity.score} of 100`}
            </p>
            <dl className="mt-5 grid gap-5 lg:grid-cols-3">
              <Fact label="What was found">{topOpportunity.evidence}</Fact>
              <Fact label="What to offer">{topOpportunity.recommended_service}</Fact>
              <Fact label="What they'd gain">{topOpportunity.expected_benefit}</Fact>
            </dl>
            <Link
              href={`/prospects/${business.id}?tab=research#opportunities`}
              className="mt-3 inline-flex min-h-11 items-center text-body font-semibold text-link hover:text-link-hover"
            >
              See every opportunity
            </Link>
          </>
        ) : (
          <Empty hint="Research them, and check their website if they have one. Both look for ways you could help.">
            No reason to get in touch yet
          </Empty>
        )}
      </Section>

      <div className="grid gap-3 lg:grid-cols-5">
        <Section title="Business details" id="details" className="lg:col-span-3">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Fact label="What they do">{business.industry}</Fact>
            <Fact label="Where">
              {business.location ?? [business.city, business.country].filter(Boolean).join(", ")}
            </Fact>
            <Fact label="Website">
              {site ? (
                <a href={business.website!} target="_blank" rel="noopener noreferrer" className={link}>
                  {business.website}
                </a>
              ) : (
                business.website
              )}
            </Fact>
            <Fact label="Phone">{business.phone}</Fact>
            <Fact label="Email">{business.email}</Fact>
            <Fact label="WhatsApp">
              {WHATSAPP_LABELS[business.whatsapp_status]}
              {business.whatsapp_number && `, ${business.whatsapp_number}`}
            </Fact>
            <Fact label="How they got here">
              {business.source ? (SOURCES[business.source] ?? humanize(business.source)) : null}
              {source && (
                <>
                  {business.source && ", found on "}
                  <a href={business.source_url!} target="_blank" rel="noopener noreferrer" className={link}>
                    {source}
                  </a>
                </>
              )}
            </Fact>
            {business.description && (
              <Fact label="About them" className="sm:col-span-2">
                {business.description}
              </Fact>
            )}
          </dl>
        </Section>

        <Section
          title="What they have online"
          id="online"
          className="lg:col-span-2"
          note={research ? `From the research on ${harareDate(research.researched_at)}` : undefined}
        >
          {research ? (
            <>
              <dl className="divide-y divide-hairline text-body">
                {ONLINE.map(({ key, label }) => (
                  <div key={key} className="flex justify-between gap-4 py-2 first:pt-0">
                    <dt>{label}</dt>
                    <dd className={online[key] ? "font-semibold" : "text-quiet"}>
                      {online[key] ? "Yes" : online[key] === false ? "None found" : "Not known"}
                    </dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4 py-2">
                  <dt>Social media</dt>
                  <dd className={online.social_platforms?.length ? "text-right font-semibold" : "text-quiet"}>
                    {online.social_platforms?.length ? online.social_platforms.join(", ") : "None found"}
                  </dd>
                </div>
              </dl>
              {online.notes && <p className="mt-2 text-note text-quiet">{online.notes}</p>}
            </>
          ) : (
            <Empty hint="Research finds this out.">Not looked up yet</Empty>
          )}
        </Section>
      </div>

      <Section title="Contacts" id="contacts" action={<AddContactForm businessId={business.id} />}>
        {business.contacts.length === 0 ? (
          <Empty hint="A message to a named person gets more answers than one to a general address.">
            No contacts yet
          </Empty>
        ) : (
          <ul className="divide-y divide-hairline">
            {business.contacts.map((contact) => (
              <li key={contact.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-row font-semibold">
                  {contact.name}
                  {contact.job_title && <span className="text-body font-normal text-quiet">, {contact.job_title}</span>}
                </p>
                <p className="mt-0.5 flex flex-wrap gap-x-4 text-body">
                  {contact.phone && (
                    <a href={`tel:${contact.phone}`} className={`${link} inline-flex min-h-11 items-center`}>
                      {contact.phone}
                    </a>
                  )}
                  {contact.email && (
                    <a href={`mailto:${contact.email}`} className={`${link} inline-flex min-h-11 items-center`}>
                      {contact.email}
                    </a>
                  )}
                </p>
                <p className="mt-0.5 text-note text-quiet">
                  {WHATSAPP_LABELS[contact.whatsapp_status]}. Details{" "}
                  {VERIFICATION_LABELS[contact.verification_status].toLowerCase()}.
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  )
}

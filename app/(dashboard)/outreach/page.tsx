import { createClient } from "@/lib/supabase/server"
import { getWhatsAppConfigStatus, getEmailConfigStatus } from "@/lib/outreach"
import { listAllSendAttempts } from "@/lib/services/outreach-send-service"
import { SendHistory } from "@/components/dashboard/send-history"
import { LoopLine } from "@/components/shell/loop-line"
import { Disclosure, PageHeader, Section } from "@/components/ui/page"
import { harareWhen } from "@/lib/dates"
import { plural } from "@/lib/labels"
import type { Enums } from "@/lib/types/database.types"

const LIMIT = 200

export default async function OutreachPage() {
  const supabase = await createClient()
  const whatsapp = getWhatsAppConfigStatus()
  const email = getEmailConfigStatus()
  const attempts = await listAllSendAttempts(supabase, LIMIT)

  // Being set up doesn't prove it works, so a failed last try is said here too.
  const lastFailed = (channel: Enums<"outreach_channel">) => {
    const last = attempts.find((attempt) => attempt.channel === channel && attempt.status !== "PENDING")
    return last?.status === "FAILED" ? harareWhen(last.attempted_at) : null
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Outreach"
        description="Can you send, and what went out? A message only ever goes when you choose Send on a prospect's page."
      />
      <LoopLine at={["send"]}>
        To send a message, open a prospect, go to Outreach, approve the message and choose Send. Then check here that it
        went out.
      </LoopLine>

      <div className="grid gap-3 lg:grid-cols-2">
        <Channel
          id="whatsapp"
          title="WhatsApp"
          ready={whatsapp.configured}
          status={whatsapp.configured ? "Ready to send from your WhatsApp Business number" : "Not set up yet"}
          lastFailed={lastFailed("WHATSAPP")}
          missing={whatsapp.configured ? [] : whatsapp.missingEnvVars}
          technical={
            whatsapp.configured
              ? [
                  ["Service", "WhatsApp Business Platform (Meta Cloud API), template messages only"],
                  ["Phone number ID", whatsapp.phoneNumberId],
                  ["Template", `${whatsapp.templateName} (${whatsapp.templateLanguage})`],
                  ["API version", whatsapp.apiVersion ?? "Default"],
                  ["Access token", "Saved, hidden"],
                ]
              : [["Service", "WhatsApp Business Platform (Meta Cloud API), template messages only"]]
          }
        />
        <Channel
          id="email"
          title="Email"
          ready={email.configured}
          status={
            email.configured
              ? `Ready to send from ${email.fromName ? `${email.fromName}, ${email.fromEmail}` : email.fromEmail}`
              : "Not set up yet"
          }
          lastFailed={lastFailed("EMAIL")}
          missing={email.configured ? [] : email.missingEnvVars}
          technical={
            email.configured
              ? [
                  ["Service", "Resend"],
                  ["API key", "Saved, hidden"],
                ]
              : [["Service", "Resend"]]
          }
        >
          {email.configured &&
            (email.replyTo
              ? `Replies go to ${email.replyTo}.`
              : "Replies go to that same address and won't show under Replies, because a reply address isn't set up.")}
        </Channel>
      </div>

      <Section title="Send history" id="history">
        <SendHistory
          limit={LIMIT}
          rows={attempts.map((attempt) => ({
            id: attempt.id,
            businessId: attempt.business_id,
            business: attempt.businessName,
            channel: attempt.channel,
            recipient: attempt.recipient_address,
            status: attempt.status,
            at: attempt.attempted_at,
            error: attempt.error_message,
            provider: attempt.provider,
            providerMessageId: attempt.provider_message_id,
          }))}
        />
      </Section>
    </div>
  )
}

/** Whether one way of sending is ready, what to do if it isn't, and the settings behind it. */
function Channel({
  id,
  title,
  ready,
  status,
  lastFailed,
  missing,
  technical,
  children,
}: {
  id: string
  title: string
  ready: boolean
  status: string
  lastFailed: string | null
  missing: string[]
  technical: [string, string][]
  children?: React.ReactNode
}) {
  return (
    <Section title={title} id={id}>
      <p className="text-row font-semibold break-words">{status}</p>
      {children && <p className="mt-1 text-body break-words text-quiet">{children}</p>}
      {!ready && (
        <p className="mt-1 text-body text-quiet">
          {plural(missing.length, "setting is", "settings are")} missing where the app is hosted. Add{" "}
          {missing.length === 1 ? "it" : "them"} there, then publish the app again. The names are below, and the README
          has the steps.
        </p>
      )}
      {ready && lastFailed && (
        <p className="mt-3 rounded-control bg-attention px-4 py-3 text-body text-on-attention">
          The last {title === "Email" ? "email" : "WhatsApp message"} didn&apos;t go out ({lastFailed}). The reason is in
          the send history.
        </p>
      )}
      <Disclosure title="Technical details" className="mt-2">
        <dl className="flex flex-col gap-2 text-note">
          {[...technical, ...(missing.length > 0 ? [["Missing settings", missing.join(", ")]] : [])].map(
            ([name, value]) => (
              <div key={name}>
                <dt className="text-quiet">{name}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            )
          )}
        </dl>
      </Disclosure>
    </Section>
  )
}

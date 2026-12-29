import { requireUser } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"
import { listRecentLeadSearches, toView } from "@/lib/services/lead-search-service"
import { LeadsWorkspace } from "@/components/leads/leads-workspace"
import { QuickAddForm } from "@/components/leads/quick-add-form"
import { LoopLine } from "@/components/shell/loop-line"
import { PageHeader } from "@/components/ui/page"

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>
}) {
  const { q } = await searchParams
  const user = await requireUser()
  const supabase = await createClient()
  const recent = (await listRecentLeadSearches(supabase, user.id, 8)).map(toView)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Find leads"
        description="Describe who you want to work with. You choose which ones to keep."
        actions={<QuickAddForm />}
      />

      <LoopLine at={["find", "review"]}>
        Describe the businesses you want, then look through what the search finds. A few that really fit are worth
        more than a long list. Untick any that don&apos;t belong and save the rest. Nobody is contacted at this stage.
      </LoopLine>

      <LeadsWorkspace initialQuery={Array.isArray(q) ? q[0] : q} recent={recent} />
    </div>
  )
}

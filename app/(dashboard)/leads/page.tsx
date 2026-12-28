import { requireUser } from "@/lib/dal"
import { createClient } from "@/lib/supabase/server"
import { listRecentLeadSearches, toView } from "@/lib/services/lead-search-service"
import { LeadsWorkspace } from "@/components/leads/leads-workspace"
import { QuickAddForm } from "@/components/leads/quick-add-form"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LoopLine } from "@/components/shell/loop-line"

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const user = await requireUser()
  const supabase = await createClient()
  const recent = (await listRecentLeadSearches(supabase, user.id, 8)).map(toView)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Find leads</h1>
        <p className="text-sm text-muted-foreground">
          Discover organizations that may need ZvikoLabz&apos; services. Quality over quantity -
          a smaller list of genuinely relevant prospects beats a large irrelevant one.
        </p>
      </div>

      <LoopLine at={["find", "review"]}>
        Describe the businesses you want, then check the list the AI finds. Tick the good ones and save them -
        nothing is contacted at this stage.
      </LoopLine>

      <LeadsWorkspace initialQuery={q} recent={recent} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a specific business</CardTitle>
        </CardHeader>
        <CardContent>
          <QuickAddForm />
        </CardContent>
      </Card>
    </div>
  )
}

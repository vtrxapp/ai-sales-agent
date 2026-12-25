import { getCurrentProfile, requireUser } from "@/lib/dal"
import { displayName } from "@/lib/profile"
import { Sidebar } from "@/components/shell/sidebar"
import { BottomNav } from "@/components/shell/bottom-nav"
import { Topbar } from "@/components/shell/topbar"
import { LeadSearchIndicator, LeadSearchProvider } from "@/components/leads/lead-search-runner"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // proxy.ts already redirects unauthenticated requests; this is the real
  // per-request check, close to the data, per the Next.js auth guide's DAL pattern.
  const user = await requireUser()
  const profile = await getCurrentProfile()

  return (
    <LeadSearchProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar name={displayName(profile?.full_name, user.email)} />
          <LeadSearchIndicator />
          {/* The page itself scrolls, never this area. Long links and emails
              wrap, and clipping sideways overflow keeps one wide item from
              making the whole page slide on a phone; tables and the board
              scroll inside their own boxes. */}
          <main className="min-w-0 flex-1 overflow-x-clip p-4 pb-[calc(7rem+env(safe-area-inset-bottom))] wrap-anywhere sm:p-6 sm:pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-8 lg:p-8 [&_table]:wrap-normal">
            <div className="mx-auto w-full max-w-7xl">{children}</div>
          </main>
        </div>
        <BottomNav />
      </div>
    </LeadSearchProvider>
  )
}

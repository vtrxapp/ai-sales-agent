import { Suspense } from "react"
import Link from "next/link"

import { getCurrentProfile, requireSession } from "@/lib/dal"
import { displayName } from "@/lib/profile"
import { Sidebar } from "@/components/shell/sidebar"
import { AccountMenu } from "@/components/shell/account-menu"
import { NotificationsBell } from "@/components/shell/notifications-bell"
import { PhoneBar } from "@/components/shell/phone-bar"
import { Logo } from "@/components/brand/logo"
import { AppRefresh } from "@/components/shell/app-refresh"
import { ConnectionBanner } from "@/components/shell/connection-banner"
import { LeadSearchIndicator, LeadSearchProvider } from "@/components/leads/lead-search-runner"

async function ProfileName() {
  const [user, profile] = await Promise.all([requireSession(), getCurrentProfile()])
  return displayName(profile?.full_name, user.email)
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // proxy.ts already redirects unauthenticated requests; this is the real
  // per-request check, close to the data, per the Next.js auth guide's DAL pattern.
  // Nothing here waits on the database, so the frame appears immediately.
  const user = await requireSession()

  const name = (
    <Suspense fallback={<span className="skeleton inline-block h-4 w-20 align-middle" />}>
      <ProfileName />
    </Suspense>
  )

  return (
    <LeadSearchProvider>
      {/* On a phone the page is a tinted sheet over ink, with a floating bar.
          On a computer the menu is a tinted column beside it. */}
      <div className="relative flex min-h-dvh flex-col bg-night lg:bg-paper lg:pl-[248px]">
        <Sidebar name={name} />
        <header className="on-ink flex items-center justify-between gap-3 px-5 pt-[max(12px,env(safe-area-inset-top))] pb-3 text-on-night lg:contents">
          <Link
            href="/overview"
            aria-label="ZvikoLabz AI Sales, overview"
            className="inline-flex min-h-11 items-center lg:hidden"
          >
            <Logo />
          </Link>
          {/* One bell only: in the ink on a phone, top right on a computer. */}
          <div className="lg:absolute lg:top-6 lg:right-8 lg:z-30">
            <NotificationsBell />
          </div>
        </header>
        <div className="empty:hidden flex flex-col gap-2 px-4 pb-3 lg:px-8 lg:pt-6 lg:pr-24 lg:pb-0">
          <ConnectionBanner />
          <LeadSearchIndicator />
        </div>
        {/* The page itself scrolls, never this area. Long links and emails
            wrap, and clipping sideways overflow keeps one wide item from
            making the whole page slide on a phone; tables and the board
            scroll inside their own boxes. */}
        <main className="min-w-0 flex-1 overflow-x-clip rounded-t-sheet bg-page px-4 pt-6 pb-[calc(7.5rem+env(safe-area-inset-bottom))] wrap-anywhere sm:px-6 lg:rounded-none lg:bg-paper lg:px-8 lg:pt-7 lg:pb-12 [&_table]:wrap-normal">
          <div className="page-body mx-auto w-full max-w-7xl">{children}</div>
        </main>
        <PhoneBar account={<AccountMenu name={name} />} />
        <AppRefresh account={user.id} />
      </div>
    </LeadSearchProvider>
  )
}

import Link from "next/link"

import { Logo } from "@/components/brand/logo"
import { AccountMenu } from "@/components/shell/account-menu"
import { NavList } from "@/components/shell/nav-list"
import { NAV_GROUPS } from "@/lib/nav"

/** The menu down the left on a computer. Phones and tablets have the bar. */
export function Sidebar({ name }: { name: React.ReactNode }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col bg-page lg:flex">
      <div className="px-6 pt-6 pb-4">
        <Link
          href="/overview"
          aria-label="ZvikoLabz AI Sales, overview"
          className="-my-2 inline-flex min-h-11 items-center"
        >
          <Logo />
        </Link>
        <p className="mt-2 text-note font-semibold">AI Sales</p>
      </div>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3">
        <NavList groups={NAV_GROUPS} />
      </nav>
      <div className="px-3 pt-2 pb-3">
        <AccountMenu name={name} />
      </div>
    </aside>
  )
}

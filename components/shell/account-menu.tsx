import Link from "next/link"
import { LogOut, UserRound } from "lucide-react"

import { signOut } from "@/app/actions/auth"
import { menuRow } from "@/components/shell/nav-list"
import { NavPending } from "@/components/shell/nav-pending"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { Button } from "@/components/ui/button"

/** Account, theme, and who is signed in: the foot of the sidebar and of "More". */
export function AccountMenu({ name }: { name: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Link href="/account" className={menuRow}>
        <UserRound aria-hidden className="size-[19px] shrink-0" />
        <span className="flex-1">Account</span>
        <NavPending />
      </Link>
      <ThemeToggle />
      <div className="flex items-center justify-between gap-2 pt-1 pl-3">
        <p className="min-w-0 text-body font-semibold break-words">{name}</p>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm" className="px-3">
            <LogOut aria-hidden />
            Sign out
          </Button>
        </form>
      </div>
    </div>
  )
}

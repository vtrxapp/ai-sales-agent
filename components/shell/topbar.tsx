import Link from "next/link"
import { UserRound } from "lucide-react"

import { signOut } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { MobileNav } from "@/components/shell/mobile-nav"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { NotificationsBell } from "@/components/shell/notifications-bell"

export function Topbar({ name }: { name: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-2 border-b border-border bg-card/90 px-3 pt-[env(safe-area-inset-top)] backdrop-blur sm:gap-3 sm:px-4">
      <MobileNav />
      <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
        <NotificationsBell />
        {/* On phones the theme switch is in the menu, so this bar fits. */}
        <div className="hidden sm:block">
          <ThemeToggle />
        </div>
        <Link
          href="/account"
          title="Account settings"
          className="flex min-w-0 max-w-40 items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium hover:bg-muted"
        >
          <UserRound className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{name}</span>
        </Link>
        <form action={signOut}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </header>
  )
}

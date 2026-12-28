import Link from "next/link"

import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

/** Shown when an address or a record doesn't exist. */
export function NotFoundScreen() {
  return (
    <div className="flex min-h-[70dvh] flex-1 flex-col items-center justify-center gap-8 p-6 text-center">
      <LogoMark className="h-12" />
      <div className="flex max-w-sm flex-col gap-2">
        <h1 className="text-panel font-semibold">We couldn&rsquo;t find that page</h1>
        <p className="text-body text-quiet">It may have been removed, or the link may be old.</p>
      </div>
      <Button asChild>
        <Link href="/overview">Go to Overview</Link>
      </Button>
    </div>
  )
}

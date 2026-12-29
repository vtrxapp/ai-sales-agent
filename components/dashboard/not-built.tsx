import Link from "next/link"

import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/ui/page"

/** A page that isn't built yet: what it will do, and where to go meanwhile. */
export function NotBuilt({
  title,
  will,
  meanwhile,
}: {
  title: string
  /** What it will do, in a sentence. */
  will: string
  meanwhile: { text: string; href: string; label: string }
}) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={title} description="Not built yet" />
      <div className="max-w-2xl rounded-card bg-card p-5 sm:p-6">
        <p className="text-row font-semibold">{will}</p>
        <p className="mt-2 text-body text-quiet">{meanwhile.text}</p>
        <Button asChild variant="outline" className="mt-5">
          <Link href={meanwhile.href}>{meanwhile.label}</Link>
        </Button>
      </div>
    </div>
  )
}

import Link from "next/link"
import { Bell } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export type Suggestion = {
  id: string
  text: string
  href: string
}

// One consistent place for every "you should look at this" nudge, computed
// from real counts (never fabricated/AI-generated) - replaces the
// previously scattered, differently-styled nudges on Overview and
// Responses with a single reusable panel.
export function Suggestions({ items }: { items: Suggestion[] }) {
  if (items.length === 0) return null

  return (
    <Card className="border-warning/50 bg-warning/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Bell className="size-4" />
          Needs your attention
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {items.map((item) => (
          <Link key={item.id} href={item.href} className="text-sm text-primary hover:underline">
            {item.text}
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}

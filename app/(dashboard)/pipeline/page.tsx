import { redirect } from "next/navigation"

// The kanban board this page used to render standalone now lives at
// /prospects?view=board (components/prospects/board-view.tsx), where it
// can also be filtered like the table view instead of always showing
// every business. This redirect exists only so bookmarks/links to
// /pipeline keep working.
export default function PipelinePage() {
  redirect("/prospects?view=board")
}

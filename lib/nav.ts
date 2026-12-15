import type { LucideIcon } from "lucide-react"
import {
  LayoutDashboard,
  ChartPie,
  Boxes,
  Megaphone,
  UserSearch,
  Building2,
  Users,
  Radio,
  FileSignature,
  BarChart3,
  Send,
  MessageCircle,
  FileText,
  Sparkles,
} from "lucide-react"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  /** Phase this section becomes functional in, per PROJECT_AUDIT.md. Omitted once live. */
  comingInPhase?: number
}

export type NavGroup = {
  /** Omitted for the first, ungrouped items (Overview, Dashboards) - rendered with no heading. */
  label?: string
  items: NavItem[]
}

// Grouped by job, not by build order - Pipeline isn't listed separately
// since it's now the "Board" view inside Prospects (see
// components/prospects/board-view.tsx), not a separate destination.
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: "Overview", href: "/overview", icon: LayoutDashboard },
      { label: "Dashboards", href: "/dashboards", icon: ChartPie },
    ],
  },
  {
    label: "Leads & prospects",
    items: [
      { label: "Find leads", href: "/leads", icon: UserSearch },
      { label: "Prospects", href: "/prospects", icon: Building2 },
    ],
  },
  {
    label: "Outreach",
    items: [
      { label: "Outreach", href: "/outreach", icon: Send },
      { label: "Responses", href: "/responses", icon: MessageCircle },
    ],
  },
  {
    label: "Dating App growth",
    items: [
      { label: "Products", href: "/products", icon: Boxes },
      { label: "Campaigns", href: "/campaigns", icon: Megaphone },
      { label: "Audiences", href: "/audiences", icon: Users, comingInPhase: 5 },
      { label: "Marketing", href: "/marketing", icon: Radio, comingInPhase: 7 },
    ],
  },
  {
    label: "Coming soon",
    items: [
      { label: "Signatures", href: "/signatures", icon: FileSignature, comingInPhase: 6 },
      { label: "Analytics", href: "/analytics", icon: BarChart3, comingInPhase: 7 },
      { label: "Proposals", href: "/proposals", icon: FileText, comingInPhase: 4 },
      { label: "AI Assistant", href: "/assistant", icon: Sparkles, comingInPhase: 8 },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)

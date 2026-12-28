import type { LucideIcon } from "lucide-react"
import {
  BarChart3,
  Boxes,
  Building2,
  ChartPie,
  FileSignature,
  FileText,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Radio,
  Send,
  UserSearch,
  Users,
} from "lucide-react"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
}

export type NavGroup = {
  /** Omitted for the first, ungrouped item (Overview). */
  label?: string
  items: NavItem[]
  /** Pages that only say what they will do. Closed by default in the menu. */
  notBuilt?: boolean
}

// Grouped by job. Pipeline isn't listed: it is the Board view in Prospects.
export const NAV_GROUPS: NavGroup[] = [
  { items: [{ label: "Overview", href: "/overview", icon: LayoutDashboard }] },
  {
    label: "Sales",
    items: [
      { label: "Find leads", href: "/leads", icon: UserSearch },
      { label: "Prospects", href: "/prospects", icon: Building2 },
      { label: "Replies", href: "/responses", icon: MessageCircle },
      { label: "Outreach", href: "/outreach", icon: Send },
    ],
  },
  {
    label: "Growth",
    items: [
      { label: "Campaigns", href: "/campaigns", icon: Megaphone },
      { label: "Products", href: "/products", icon: Boxes },
    ],
  },
  { label: "Results", items: [{ label: "Dashboards", href: "/dashboards", icon: ChartPie }] },
  {
    label: "Not built yet",
    notBuilt: true,
    items: [
      { label: "Proposals", href: "/proposals", icon: FileText },
      { label: "Audiences", href: "/audiences", icon: Users },
      { label: "Marketing", href: "/marketing", icon: Radio },
      { label: "Signatures", href: "/signatures", icon: FileSignature },
      { label: "Analytics", href: "/analytics", icon: BarChart3 },
      { label: "AI Assistant", href: "/assistant", icon: MessagesSquare },
    ],
  },
]

/** Is this menu item the page being shown, or the one it belongs to? */
export function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

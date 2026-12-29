import { NotBuilt } from "@/components/dashboard/not-built"

export default function AnalyticsPage() {
  return (
    <NotBuilt
      title="Analytics"
      will="This will show website visits, sign-ups and how many visitors become customers."
      meanwhile={{
        text: "For leads, messages and replies, use Dashboards.",
        href: "/dashboards",
        label: "Open Dashboards",
      }}
    />
  )
}

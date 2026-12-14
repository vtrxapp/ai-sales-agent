import { BarChart3 } from "lucide-react"

import { PhaseStub } from "@/components/dashboard/phase-stub"

export default function AnalyticsPage() {
  return (
    <PhaseStub
      title="Analytics"
      icon={BarChart3}
      phase={7}
      description="This section will show website traffic, sign-ups and conversions. It isn't built yet. For lead and outreach numbers, use the Overview page."
    />
  )
}

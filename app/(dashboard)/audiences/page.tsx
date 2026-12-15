import { Users } from "lucide-react"

import { PhaseStub } from "@/components/dashboard/phase-stub"

export default function AudiencesPage() {
  return (
    <PhaseStub
      title="Audiences"
      icon={Users}
      phase={5}
      description="This section will help you find groups, communities and partners for the Dating App. It isn't built yet."
    />
  )
}

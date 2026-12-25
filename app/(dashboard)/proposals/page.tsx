import { FileText } from "lucide-react"

import { PhaseStub } from "@/components/dashboard/phase-stub"

export default function ProposalsPage() {
  return (
    <PhaseStub
      title="Proposals"
      icon={FileText}
      phase={4}
      description="This section will help you write and track proposals for interested businesses. It isn't built yet."
    />
  )
}

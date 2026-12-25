import { Sparkles } from "lucide-react"

import { PhaseStub } from "@/components/dashboard/phase-stub"

export default function AssistantPage() {
  return (
    <PhaseStub
      title="AI Assistant"
      icon={Sparkles}
      phase={8}
      description="This section will let you ask questions about your leads and results in plain English. It isn't built yet."
    />
  )
}

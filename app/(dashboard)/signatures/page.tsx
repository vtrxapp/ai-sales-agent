import { FileSignature } from "lucide-react"

import { PhaseStub } from "@/components/dashboard/phase-stub"

export default function SignaturesPage() {
  return (
    <PhaseStub
      title="Signatures"
      icon={FileSignature}
      phase={6}
      description="This section will track sign-ups and supporters, with their consent. It isn't built yet."
    />
  )
}

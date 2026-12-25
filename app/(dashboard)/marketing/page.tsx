import { Radio } from "lucide-react"

import { PhaseStub } from "@/components/dashboard/phase-stub"

export default function MarketingPage() {
  return (
    <PhaseStub
      title="Marketing"
      icon={Radio}
      phase={7}
      description="This section will show how your marketing campaigns and channels are performing. It isn't built yet."
    />
  )
}

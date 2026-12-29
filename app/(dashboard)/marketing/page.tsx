import { NotBuilt } from "@/components/dashboard/not-built"

export default function MarketingPage() {
  return (
    <NotBuilt
      title="Marketing"
      will="This will show how your marketing campaigns and channels are doing."
      meanwhile={{
        text: "For now, Campaigns keeps the goal, audience and dates of each one.",
        href: "/campaigns",
        label: "Open Campaigns",
      }}
    />
  )
}

import { NotBuilt } from "@/components/dashboard/not-built"

export default function AudiencesPage() {
  return (
    <NotBuilt
      title="Audiences"
      will="This will help you find groups, communities and partners for the Dating App."
      meanwhile={{
        text: "For now, write who a campaign is for when you make it.",
        href: "/campaigns",
        label: "Open Campaigns",
      }}
    />
  )
}

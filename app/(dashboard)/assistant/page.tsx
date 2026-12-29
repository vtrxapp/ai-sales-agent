import { NotBuilt } from "@/components/dashboard/not-built"

export default function AssistantPage() {
  return (
    <NotBuilt
      title="AI Assistant"
      will="This will answer questions about your leads and results in plain English."
      meanwhile={{
        text: "For now, Overview shows what needs you, and Dashboards shows how it is going.",
        href: "/overview",
        label: "Open Overview",
      }}
    />
  )
}

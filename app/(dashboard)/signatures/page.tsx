import { NotBuilt } from "@/components/dashboard/not-built"

export default function SignaturesPage() {
  return (
    <NotBuilt
      title="Signatures"
      will="This will keep track of sign-ups and supporters, with their consent."
      meanwhile={{
        text: "For now, a campaign can say that collecting signatures is what it is for.",
        href: "/campaigns",
        label: "Open Campaigns",
      }}
    />
  )
}

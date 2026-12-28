import { NotBuilt } from "@/components/dashboard/not-built"

export default function ProposalsPage() {
  return (
    <NotBuilt
      title="Proposals"
      will="This will help you write and follow proposals for businesses that are interested."
      meanwhile={{
        text: "For now, write it yourself and set the business to Proposal sent, so you can find it again.",
        href: "/prospects?status=MEETING",
        label: "See who is at Meeting",
      }}
    />
  )
}

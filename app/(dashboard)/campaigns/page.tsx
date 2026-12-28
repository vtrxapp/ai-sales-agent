import Link from "next/link"
import { Megaphone } from "lucide-react"

import { createClient } from "@/lib/supabase/server"
import { listCampaigns } from "@/lib/services/campaign-service"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/dashboard/empty-state"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { harareDate } from "@/lib/dates"

export default async function CampaignsPage() {
  const supabase = await createClient()
  const campaigns = await listCampaigns(supabase)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
          <p className="text-sm text-muted-foreground">
            All campaigns across ZvikoLabz and the Dating App.
          </p>
        </div>
        <Button asChild className="self-start">
          <Link href="/campaigns/new">New campaign</Link>
        </Button>
      </div>

      {campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No campaigns yet"
          description="Create your first campaign to start tracking it here."
          action={
            <Button asChild size="sm">
              <Link href="/campaigns/new">New campaign</Link>
            </Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((campaign) => (
              <TableRow key={campaign.id}>
                <TableCell>
                  <Link href={`/campaigns/${campaign.id}`} className="font-medium hover:underline">
                    {campaign.name}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {campaign.products?.name ?? "-"}
                </TableCell>
                <TableCell className="text-muted-foreground">{campaign.campaign_type}</TableCell>
                <TableCell>
                  <Badge variant="outline">{campaign.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {harareDate(campaign.created_at)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

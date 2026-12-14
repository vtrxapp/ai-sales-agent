"use client"

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Send } from "lucide-react"

import type { OutreachActivityPoint } from "@/lib/services/analytics-service"
import { EmptyState } from "@/components/dashboard/empty-state"
import { CHART_TOOLTIP_CONTENT_STYLE, CHART_TOOLTIP_LABEL_STYLE } from "@/components/dashboard/charts/chart-tooltip-style"

function formatWeekLabel(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
}

// Sent vs. failed are outcomes (good/bad), not arbitrary categories, so this
// reuses the app's existing success/destructive status colors - the same ones
// the SENT/FAILED badges use elsewhere - rather than the categorical chart ramp.
export function OutreachActivityChart({ data }: { data: OutreachActivityPoint[] }) {
  if (data.length === 0 || data.every((point) => point.sent === 0 && point.failed === 0)) {
    return (
      <EmptyState
        icon={Send}
        title="No outreach sent yet"
        description="Approved outreach sends will show up here once they go out."
      />
    )
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barGap={2}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis
          dataKey="weekStart"
          tickFormatter={formatWeekLabel}
          stroke="var(--chart-axis)"
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: "var(--chart-axis)" }}
        />
        <YAxis
          allowDecimals={false}
          stroke="var(--chart-axis)"
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={32}
        />
        <Tooltip
          contentStyle={CHART_TOOLTIP_CONTENT_STYLE}
          labelStyle={CHART_TOOLTIP_LABEL_STYLE}
          labelFormatter={(value) => `Week of ${formatWeekLabel(value as string)}`}
        />
        <Legend
          verticalAlign="top"
          align="right"
          height={28}
          formatter={(value) => <span style={{ color: "var(--foreground)", fontSize: "0.75rem" }}>{value}</span>}
        />
        <Bar dataKey="sent" name="Sent" fill="var(--success)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        <Bar dataKey="failed" name="Failed" fill="var(--destructive)" radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ResponsiveContainer>
  )
}

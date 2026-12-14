"use client"

import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { TrendingUp } from "lucide-react"

import type { LeadsOverTimePoint } from "@/lib/services/analytics-service"
import { EmptyState } from "@/components/dashboard/empty-state"
import { CHART_TOOLTIP_CONTENT_STYLE, CHART_TOOLTIP_LABEL_STYLE } from "@/components/dashboard/charts/chart-tooltip-style"

function formatWeekLabel(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
}

export function LeadsOverTimeChart({ data }: { data: LeadsOverTimePoint[] }) {
  if (data.length === 0 || data.every((point) => point.count === 0)) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="No leads discovered yet"
        description="Run a search on the Leads page to start building this trend."
      />
    )
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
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
          formatter={(value) => [value, "Leads discovered"]}
        />
        <Line
          type="monotone"
          dataKey="count"
          name="Leads discovered"
          stroke="var(--chart-1)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--chart-1)", strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

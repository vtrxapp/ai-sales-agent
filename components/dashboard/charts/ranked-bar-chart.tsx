"use client"

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { BarChart3 } from "lucide-react"

import type { RankedItem } from "@/lib/services/analytics-service"
import { EmptyState } from "@/components/dashboard/empty-state"
import { CHART_TOOLTIP_CONTENT_STYLE, CHART_TOOLTIP_LABEL_STYLE } from "@/components/dashboard/charts/chart-tooltip-style"

// Ranked horizontal bars, single hue - the row label already carries identity,
// so color would be redundant (per the dataviz skill's guidance for part-to-whole
// rankings over a donut/pie).
export function RankedBarChart({
  data,
  emptyTitle,
  emptyDescription,
  valueLabel = "Count",
}: {
  data: RankedItem[]
  emptyTitle: string
  emptyDescription: string
  valueLabel?: string
}) {
  if (data.length === 0) {
    return <EmptyState icon={BarChart3} title={emptyTitle} description={emptyDescription} />
  }

  const height = Math.max(160, data.length * 36 + 24)

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 16, bottom: 0, left: 0 }}
        barCategoryGap={8}
      >
        <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
        <XAxis
          type="number"
          allowDecimals={false}
          stroke="var(--chart-axis)"
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: "var(--chart-axis)" }}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={110}
          stroke="var(--chart-axis)"
          tick={{ fill: "var(--foreground)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          contentStyle={CHART_TOOLTIP_CONTENT_STYLE}
          labelStyle={CHART_TOOLTIP_LABEL_STYLE}
          cursor={{ fill: "var(--muted)" }}
          formatter={(value) => [value, valueLabel]}
        />
        <Bar dataKey="count" name={valueLabel} fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={24} />
      </BarChart>
    </ResponsiveContainer>
  )
}

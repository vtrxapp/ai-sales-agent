import type { CSSProperties } from "react"

// Shared Recharts tooltip styling so every chart on Overview reads as one system.
export const CHART_TOOLTIP_CONTENT_STYLE: CSSProperties = {
  background: "var(--popover)",
  color: "var(--popover-foreground)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-md)",
  fontSize: "0.75rem",
  padding: "0.5rem 0.75rem",
}

export const CHART_TOOLTIP_LABEL_STYLE: CSSProperties = {
  color: "var(--popover-foreground)",
  fontWeight: 600,
  marginBottom: "0.25rem",
}

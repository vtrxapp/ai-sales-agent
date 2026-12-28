import Link from "next/link"
import { ChevronDown, ChevronLeft } from "lucide-react"

import { cn } from "@/lib/utils"

// The building blocks every page is made of.

/** Page title, an optional line under it, and an optional way back. */
export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  back?: { href: string; label: string }
  actions?: React.ReactNode
}) {
  return (
    // The space on the right on a computer is where the bell sits.
    <div className="lg:pr-14">
      {back && (
        <Link
          href={back.href}
          className="-ml-1 inline-flex min-h-11 items-center gap-1 text-body font-medium text-link hover:text-link-hover"
        >
          <ChevronLeft aria-hidden className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-title-phone font-semibold break-words sm:text-title">{title}</h1>
          {description && <div className="mt-2 max-w-2xl text-body text-quiet">{description}</div>}
        </div>
        {actions}
      </div>
    </div>
  )
}

/** A white card with a heading. */
export function Section({
  title,
  id,
  note,
  action,
  className,
  children,
}: {
  title: string
  /** Also used to link to it: /page#id. */
  id: string
  note?: React.ReactNode
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("min-w-0 rounded-card bg-card p-5 sm:p-6", className)}>
      <div className="flex items-start justify-between gap-x-4">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-heading font-semibold">
            {title}
          </h2>
          {note && <p className="mt-1 text-note text-quiet">{note}</p>}
        </div>
        {action && <div className="-my-2.5 shrink-0">{action}</div>}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

const NOTICE_TONES = {
  done: "bg-done text-on-done",
  problem: "bg-problem text-on-problem",
  progress: "bg-progress text-on-progress",
  attention: "bg-attention text-on-attention",
}

// A message box. Problems are announced at once by screen readers when they
// appear; everything else politely.
export function Notice({
  tone,
  live = true,
  className,
  children,
}: {
  tone: keyof typeof NOTICE_TONES
  /** false for a notice that is simply part of the page. */
  live?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      role={live ? (tone === "problem" ? "alert" : "status") : undefined}
      className={cn("rounded-banner p-4 text-body", NOTICE_TONES[tone], className)}
    >
      {children}
    </div>
  )
}

/** Error text beside the control it is about. */
export function ErrorText({ id, className, children }: { id?: string; className?: string; children?: React.ReactNode }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className={cn("text-body font-medium text-danger", className)}>
      {children}
    </p>
  )
}

/** An empty list: what is true and, on a quiet line, what to do about it. */
export function Empty({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="py-2">
      <p className="text-row font-semibold">{children}</p>
      {hint && <p className="mt-1 text-body text-quiet">{hint}</p>}
    </div>
  )
}

/** Something longer that opens where it is. */
export function Disclosure({
  title,
  note,
  open,
  className,
  children,
}: {
  title: React.ReactNode
  note?: React.ReactNode
  open?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <details open={open} className={cn("group/open min-w-0", className)}>
      <summary className="flex min-h-11 list-none items-center gap-2 rounded-item text-body font-semibold text-link hover:text-link-hover">
        <ChevronDown aria-hidden className="size-4 shrink-0 -rotate-90 transition-transform group-open/open:rotate-0" />
        <span className="min-w-0">{title}</span>
        {note && <span className="min-w-0 text-note font-normal text-quiet">{note}</span>}
      </summary>
      <div className="pt-1 pb-2">{children}</div>
    </details>
  )
}

/** A named fact: the name small and quiet, the fact under it. Missing ones say so. */
export function Fact({ label, className, children }: { label: string; className?: string; children?: React.ReactNode }) {
  const missing = children === null || children === undefined || children === ""
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-note text-quiet">{label}</dt>
      <dd className={cn("mt-0.5 text-body break-words", missing && "text-quiet")}>{missing ? "Not known" : children}</dd>
    </div>
  )
}

/** A score as a bar: a figure out of its highest, with the reason beside it. */
export function ScoreBar({
  label,
  value,
  max,
  reason,
}: {
  label: string
  value: number | null
  max: number
  reason?: React.ReactNode
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-body">
        <span>{label}</span>
        <span className="shrink-0 tabular-nums">
          <span className="font-semibold">{value ?? "Not scored"}</span>
          {value !== null && <span className="text-quiet"> of {max}</span>}
        </span>
      </div>
      <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-tint">
        <div
          className="h-full rounded-full bg-solid"
          style={{ width: `${Math.min(100, Math.max(0, ((value ?? 0) / max) * 100))}%` }}
        />
      </div>
      {reason && <p className="mt-1.5 text-note text-quiet">{reason}</p>}
    </div>
  )
}

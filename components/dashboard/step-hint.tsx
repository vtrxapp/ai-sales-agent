import Link from "next/link"

// A one-line "where am I in the process?" hint for beginners. The six steps
// match the walkthrough: find, review, save/manage, qualify, write, send/track.
const STEPS = [
  { n: 1, label: "Find", href: "/leads" },
  { n: 2, label: "Review", href: "/leads" },
  { n: 3, label: "Save & manage", href: "/prospects" },
  { n: 4, label: "Qualify", href: "/prospects" },
  { n: 5, label: "Write message", href: "/prospects" },
  { n: 6, label: "Send & track", href: "/responses" },
] as const

export function StepHint({ steps, children }: { steps: number[]; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-container border border-border bg-muted/40 p-4 text-sm">
      <ol className="flex flex-wrap gap-1.5 text-xs" aria-label="Steps">
        {STEPS.map((step) => {
          const current = steps.includes(step.n)
          return (
            <li key={step.n}>
              <Link
                href={step.href}
                aria-current={current ? "step" : undefined}
                className={
                  current
                    ? "rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground"
                    : "rounded-full px-2 py-0.5 text-muted-foreground hover:text-foreground"
                }
              >
                {step.n}. {step.label}
              </Link>
            </li>
          )
        })}
      </ol>
      <p className="text-muted-foreground">{children}</p>
    </div>
  )
}

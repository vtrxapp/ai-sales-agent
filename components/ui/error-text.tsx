import { cn } from "@/lib/utils"

/** Error text beside the control it is about. */
export function ErrorText({ id, className, children }: { id?: string; className?: string; children?: React.ReactNode }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className={cn("text-body font-medium text-danger", className)}>
      {children}
    </p>
  )
}

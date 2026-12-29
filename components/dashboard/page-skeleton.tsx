import { Skeleton } from "@/components/ui/skeleton"

// Shown instantly when you click to another page, while the server loads
// its data, so a click never looks like it did nothing.
export function PageSkeleton() {
  return (
    <div role="status" aria-live="polite" className="loading-outline flex flex-col gap-4">
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col gap-3 pb-2">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="flex flex-col gap-4 rounded-card bg-card p-5 sm:p-6">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-2/3" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-card bg-card p-5 sm:p-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-14" />
          </div>
        ))}
      </div>
    </div>
  )
}

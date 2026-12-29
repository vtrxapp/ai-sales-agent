import { Logo } from "@/components/brand/logo"

/** Signing in: ink with the logo on one side, the form on the page tint on the other. On a phone, a sheet over the ink. */
export function EntryScreen({
  title,
  intro,
  children,
}: {
  title: string
  intro: string
  children: React.ReactNode
}) {
  return (
    <main className="flex min-h-dvh flex-col bg-night lg:flex-row">
      <div className="on-ink flex flex-col gap-5 px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-9 text-on-night lg:w-1/2 lg:justify-between lg:p-12">
        <Logo size="lg" className="logo-join self-start" />
        <p className="max-w-md text-row text-on-night-quiet lg:text-panel lg:font-semibold lg:text-on-night">
          Find businesses, write to them and follow every reply. Nothing is sent until you say so.
        </p>
      </div>
      <div className="flex flex-1 flex-col rounded-t-sheet bg-page px-6 pt-8 pb-12 lg:w-1/2 lg:flex-none lg:items-center lg:justify-center lg:rounded-none">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-title-phone font-semibold sm:text-title">{title}</h1>
          <p className="mt-2 text-body text-quiet">{intro}</p>
          {children}
        </div>
      </div>
    </main>
  )
}

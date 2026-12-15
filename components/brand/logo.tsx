import Image from "next/image"

import { cn } from "@/lib/utils"

// The two files differ only in the wordmark colour: navy text for light
// backgrounds, white text for dark ones. `tone` picks one for a surface that
// is always dark (the sidebar); "auto" follows the light/dark theme.
export function Logo({ tone = "auto", className }: { tone?: "auto" | "onDark"; className?: string }) {
  const size = { width: 514, height: 96 }
  if (tone === "onDark") {
    return <Image src="/logo-dark.png" alt="Zviko Labz" {...size} priority className={cn("h-6 w-auto", className)} />
  }
  return (
    <>
      <Image src="/logo-light.png" alt="Zviko Labz" {...size} priority className={cn("h-6 w-auto dark:hidden", className)} />
      <Image src="/logo-dark.png" alt="Zviko Labz" {...size} priority className={cn("hidden h-6 w-auto dark:block", className)} />
    </>
  )
}

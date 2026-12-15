import Image from "next/image"

import { cn } from "@/lib/utils"

// Fixed height, natural width, and never stretched by a flex/grid parent
// (shrink-0 + self-start + object-contain).
const BASE = "h-6 w-auto shrink-0 self-start object-contain"

// The two files differ only in the wordmark colour: navy text for light
// backgrounds, white text for dark ones. `tone` picks one for a surface that
// is always dark; "auto" follows the light/dark theme.
export function Logo({ tone = "auto", className }: { tone?: "auto" | "onDark"; className?: string }) {
  const size = { width: 514, height: 96 }
  if (tone === "onDark") {
    return <Image src="/logo-dark.png" alt="ZvikoLabz" {...size} priority className={cn(BASE, className)} />
  }
  return (
    <>
      <Image src="/logo-light.png" alt="ZvikoLabz" {...size} priority className={cn(BASE, "dark:hidden", className)} />
      <Image src="/logo-dark.png" alt="ZvikoLabz" {...size} priority className={cn(BASE, "hidden dark:block", className)} />
    </>
  )
}

/** Just the blue mark, no wordmark. Same file works on light and dark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <Image
      src="/logo-mark.png"
      alt="ZvikoLabz"
      width={99}
      height={99}
      priority
      className={cn("size-10 shrink-0 self-start object-contain", className)}
    />
  )
}

import { cn } from "@/lib/utils"

// The ZvikoLabz mark, exactly as drawn on zvikolabz.dev. One colour only: it
// takes the colour of the text around it, ink on light and off-white on ink.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="22 24 76 72"
      className={cn("h-7 w-auto shrink-0", className)}
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M26 28H94V46L66 56H26Z" />
      <path d="M26 66H50V82H94V92H26Z" />
    </svg>
  )
}

// The mark with the name, in the proportions used on the website.
export function Logo({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  const lg = size === "lg"
  return (
    <span className={cn("inline-flex items-center", lg ? "gap-3" : "gap-[11px]", className)}>
      <LogoMark className={lg ? "h-9" : "h-[26px]"} />
      <span
        className={cn(
          "logo-name leading-7 font-semibold tracking-[-0.045em]",
          lg ? "text-[2rem]" : "text-[1.4375rem]"
        )}
      >
        ZvikoLabz
      </span>
    </span>
  )
}

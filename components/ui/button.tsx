"use client"

import * as React from "react"
import { useFormStatus } from "react-dom"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { Dots } from "@/components/ui/dots"
import { cn } from "@/lib/utils"

// Buttons are pills, at least 44px tall. One "default" (accent) button per
// view: it is the thing to do next.
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full text-center font-semibold disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "on-accent bg-accent text-on-accent hover:bg-accent/90 active:bg-accent/85 disabled:bg-accent/60",
        secondary: "bg-solid text-on-solid hover:bg-solid/90 active:bg-solid/85 disabled:bg-solid/60",
        outline: "border-2 border-ink/15 bg-card text-ink hover:bg-paper active:bg-tint disabled:text-quiet",
        destructive:
          "bg-danger-fill text-white hover:bg-danger-fill/90 active:bg-danger-fill/85 disabled:bg-danger-fill/60",
        ghost: "text-link hover:bg-ink/7 active:bg-ink/10 disabled:text-quiet",
        link: "text-link underline underline-offset-2 hover:text-link-hover",
        // On an ink bar or card, where accent already means "do this".
        onInk: "bg-white/10 text-on-night hover:bg-white/15 active:bg-white/20 disabled:text-on-night-quiet",
        // The one button on an accent card.
        ink: "bg-on-accent text-white hover:bg-on-accent/90 active:bg-on-accent/85 disabled:bg-on-accent/60",
      },
      size: {
        sm: "min-h-11 px-4 text-note",
        default: "min-h-12 px-5 text-body",
        lg: "min-h-14 px-6 text-row",
        icon: "icon-button size-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Show the dots and block clicks, for work not driven by a <form>. */
    loading?: boolean
  }

// Every submit button tracks its own form automatically: while the form is
// submitting, the button that was clicked shows the dots and every submit
// button in that form is disabled, so a second click can't send it twice.
function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  type,
  disabled,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const { pending } = useFormStatus()
  const isSubmit = !asChild && (type === undefined || type === "submit")
  const formPending = isSubmit && pending

  // Which button started the submission? Reset when the form finishes,
  // using React's "adjust state during render" pattern (no effect needed).
  const [clicked, setClicked] = React.useState(false)
  const [prevPending, setPrevPending] = React.useState(pending)
  if (pending !== prevPending) {
    setPrevPending(pending)
    if (!pending) setClicked(false)
  }

  const busy = loading || (formPending && clicked)

  if (asChild) {
    return (
      <Slot
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        onClick={onClick}
        {...props}
      >
        {children}
      </Slot>
    )
  }

  return (
    <button
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading || formPending}
      aria-busy={busy || undefined}
      onClick={(event) => {
        if (isSubmit) setClicked(true)
        onClick?.(event)
      }}
      {...props}
    >
      {busy && <Dots />}
      {children}
    </button>
  )
}

export { Button, buttonVariants }

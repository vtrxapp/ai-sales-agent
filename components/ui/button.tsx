"use client"

import * as React from "react"
import { useFormStatus } from "react-dom"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  // active:scale gives an instant "pressed" feel on every click, before any
  // network work starts; motion-reduce users get the colour change only.
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.97] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-wait [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-6",
        icon: "h-9 w-9",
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
    /** Show a spinner and block clicks, for work not driven by a <form>. */
    loading?: boolean
  }

// Every submit button tracks its own form automatically: while the form is
// submitting, the button that was clicked shows a spinner and every submit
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
      {busy && <Loader2 aria-hidden className="animate-spin" />}
      {children}
    </button>
  )
}

export { Button, buttonVariants }

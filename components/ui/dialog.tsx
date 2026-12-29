"use client"

// Panels and questions that open over the page, on the browser's own
// <dialog>: it keeps the keyboard inside, closes on Escape and gives focus
// back to whatever opened it. The movement is in globals.css.

import { useEffect, useId, useRef } from "react"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

function useNativeDialog(open: boolean) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (!element || element.open === open) return
    if (open) element.showModal()
    else element.close()
  }, [open])
  return dialog
}

/** A panel that slides in from the right, for help and longer forms. */
export function SidePanel({
  open,
  onClose,
  title,
  closeOnBackdrop = false,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  // Only for panels with nothing to lose. A panel with a form stays open on
  // a stray click outside it.
  closeOnBackdrop?: boolean
  children: React.ReactNode
}) {
  const dialog = useNativeDialog(open)
  const titleId = useId()
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose()
      }}
      className="panel panel-right"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 px-5 pt-[max(16px,env(safe-area-inset-top))] pb-3 sm:px-6">
          <h2 id={titleId} className="text-panel font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="icon-button -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-ink/7"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-6">
          {children}
        </div>
      </div>
    </dialog>
  )
}

/** Asks before something important. The buttons are the caller's own, and say what they do. */
export function ConfirmDialog({
  open,
  onClose,
  title,
  busy = false,
  wide = false,
  children,
  actions,
}: {
  open: boolean
  onClose: () => void
  title: string
  /** While true it can't be closed: that would hide whether it worked. */
  busy?: boolean
  wide?: boolean
  children?: React.ReactNode
  actions: React.ReactNode
}) {
  const dialog = useNativeDialog(open)
  const titleId = useId()
  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className={cn("confirm", wide && "confirm-wide")}
      onClose={onClose}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
    >
      <div className="flex max-h-[inherit] flex-col">
        <h2 id={titleId} className="shrink-0 px-6 pt-6 text-heading font-semibold break-words">
          {title}
        </h2>
        {children && (
          <div className="mt-2 min-h-0 overflow-y-auto overscroll-contain px-6 text-body text-quiet">{children}</div>
        )}
        <div className="flex shrink-0 flex-col-reverse gap-2 p-6 sm:flex-row sm:justify-end [&_button]:w-full sm:[&_button]:w-auto">
          {actions}
        </div>
      </div>
    </dialog>
  )
}

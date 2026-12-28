"use client"

import { useCallback, useEffect } from "react"

const QUESTION = "Leave without saving? What you typed will be lost."

/**
 * Asks before typed text is lost: when the page is closed or reloaded, and
 * when a link leads to another page. Call the returned function before
 * throwing the text away yourself.
 */
export function useUnsavedChanges(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return
    const onLeave = (event: BeforeUnloadEvent) => event.preventDefault()
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!link || link.target === "_blank" || link.origin !== location.origin || link.pathname === location.pathname) return
      if (!window.confirm(QUESTION)) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    window.addEventListener("beforeunload", onLeave)
    document.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", onLeave)
      document.removeEventListener("click", onClick, true)
    }
  }, [unsaved])

  return useCallback(() => !unsaved || window.confirm(QUESTION), [unsaved])
}

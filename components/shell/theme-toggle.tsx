"use client"

import { useSyncExternalStore } from "react"

import { THEME_COLORS, THEME_STORAGE_KEY, parseThemeChoice, resolveTheme, type ThemeChoice } from "@/lib/theme"
import { cn } from "@/lib/utils"

const CHANGE_EVENT = "themechange"

function readChoice(): ThemeChoice {
  try {
    return parseThemeChoice(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return "system"
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener("storage", onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

function setChoice(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, choice)
  } catch {
    // Storage blocked (private mode): the theme still changes for this page.
  }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
  const theme = resolveTheme(choice, prefersDark)
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme])
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

const OPTIONS: { value: ThemeChoice; label: string; name: string }[] = [
  { value: "light", label: "Light", name: "Light" },
  { value: "dark", label: "Dark", name: "Dark" },
  { value: "system", label: "Device", name: "Match my device" },
]

export function ThemeToggle({ className }: { className?: string }) {
  const choice = useSyncExternalStore(subscribe, readChoice, () => "system" as ThemeChoice)

  return (
    <div role="group" aria-label="Light or dark" className={cn("grid grid-cols-3 rounded-full bg-ink/7 p-1", className)}>
      {OPTIONS.map(({ value, label, name }) => (
        <button
          key={value}
          type="button"
          aria-pressed={choice === value}
          aria-label={name === label ? undefined : `${label}: ${name.toLowerCase()}`}
          onClick={() => setChoice(value)}
          className={cn(
            "min-h-11 rounded-full px-2 text-note font-semibold",
            choice === value ? "bg-solid text-on-solid" : "text-ink hover:bg-ink/7"
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

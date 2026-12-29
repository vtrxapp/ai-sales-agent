export type ThemeChoice = "light" | "dark" | "system"

export const THEME_STORAGE_KEY = "theme"

// Colours the phone's status bar to match the ink at the top of every page
// (--night in globals.css).
export const THEME_COLORS = { light: "#061a2e", dark: "#12324f" } as const

// Runs in <head> before the page paints, so there is no flash of the wrong
// theme. It also follows the device setting live while the choice is "system",
// and a change made in another tab. Blocked storage counts as "system".
export const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var m=window.matchMedia("(prefers-color-scheme: dark)");var apply=function(){var t=null;try{t=localStorage.getItem(k)}catch(e){}var dark=t==="dark"||((t!=="light")&&m.matches);var n=dark?"dark":"light";document.documentElement.dataset.theme=n;var c=document.querySelector("meta[name=theme-color]");if(!c){c=document.createElement("meta");c.name="theme-color";document.head.appendChild(c)}c.content=${JSON.stringify(THEME_COLORS)}[n]};apply();m.addEventListener("change",apply);window.addEventListener("storage",apply)}catch(e){}})()`

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): "light" | "dark" {
  if (choice === "system") return prefersDark ? "dark" : "light"
  return choice
}

export function parseThemeChoice(value: string | null): ThemeChoice {
  return value === "light" || value === "dark" ? value : "system"
}

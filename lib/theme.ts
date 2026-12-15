export type ThemeChoice = "light" | "dark" | "system"

export const THEME_STORAGE_KEY = "theme"

// Runs in <head> before the page paints, so there is no flash of the wrong
// theme. It also follows the device setting live while the choice is "system".
export const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var m=window.matchMedia("(prefers-color-scheme: dark)");var apply=function(){var t=localStorage.getItem(k);var dark=t==="dark"||((t!=="light")&&m.matches);document.documentElement.dataset.theme=dark?"dark":"light"};apply();m.addEventListener("change",apply)}catch(e){}})()`

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): "light" | "dark" {
  if (choice === "system") return prefersDark ? "dark" : "light"
  return choice
}

export function parseThemeChoice(value: string | null): ThemeChoice {
  return value === "light" || value === "dark" ? value : "system"
}

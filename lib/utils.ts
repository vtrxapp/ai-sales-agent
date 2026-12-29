import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Tells the merger that these are text sizes and corners, so that "text-note"
// and "text-quiet" (a size and a colour) can be used together.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["note", "body", "row", "heading", "panel", "hero", "title", "title-phone"],
      radius: ["card", "control", "item", "row", "banner", "hero", "sheet"],
      shadow: ["float"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

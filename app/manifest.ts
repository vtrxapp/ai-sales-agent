import type { MetadataRoute } from "next"

// Lets the app be added to a phone's Home Screen and open full screen,
// without the browser's address bar and buttons.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ZvikoLabz AI Sales",
    short_name: "ZvikoLabz",
    description: "Find leads, reach out and track replies.",
    start_url: "/overview",
    scope: "/",
    display: "standalone",
    background_color: "#061a2e",
    theme_color: "#061a2e",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  }
}

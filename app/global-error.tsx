"use client"

import "./globals.css"
import { ErrorScreen } from "@/components/shell/status-screen"
import { THEME_INIT_SCRIPT } from "@/lib/theme"

// Replaces the whole document when the root layout itself fails.
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>ZvikoLabz AI Sales</title>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  )
}

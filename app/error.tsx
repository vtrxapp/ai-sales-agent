"use client"

import { ErrorScreen } from "@/components/shell/status-screen"

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />
}

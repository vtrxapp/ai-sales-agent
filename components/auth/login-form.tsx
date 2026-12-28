"use client"

import { useActionState, useState } from "react"

import { signInWithPassword, signInWithMagicLink } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ErrorText } from "@/components/ui/error-text"

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"password" | "magic-link">("password")
  // Kept here so it stays typed after an error and when changing between the
  // two ways to sign in.
  const [email, setEmail] = useState("")
  const [passwordState, passwordAction, passwordPending] = useActionState(signInWithPassword, null)
  const [linkState, linkAction, linkPending] = useActionState(signInWithMagicLink, null)

  const byLink = mode === "magic-link"
  const error = byLink ? linkState?.error : passwordState?.error
  const pending = byLink ? linkPending : passwordPending
  const described = error ? "sign-in-error" : undefined

  return (
    // Always `action=`, so a password can never end up in the web address,
    // even when Sign in is tapped before the page has finished loading.
    <form key={mode} action={byLink ? linkAction : passwordAction} className="mt-6 flex flex-col gap-5">
      {!byLink && <input type="hidden" name="next" value={next} />}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="you@zvikolabz.dev"
          autoComplete="username"
          autoCapitalize="none"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-describedby={described}
        />
      </div>
      {!byLink && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-describedby={described}
          />
        </div>
      )}
      {!pending && <ErrorText id="sign-in-error">{error}</ErrorText>}
      {byLink && linkState?.message && !pending && (
        <p role="status" className="text-body font-medium text-positive">
          {linkState.message}
        </p>
      )}
      <Button type="submit" size="lg" loading={pending} className="w-full">
        {byLink ? (pending ? "Sending link" : "Send magic link") : pending ? "Signing in" : "Sign in"}
      </Button>
      <Button type="button" variant="ghost" onClick={() => setMode(byLink ? "password" : "magic-link")}>
        {byLink ? "Use password instead" : "Sign in with a magic link instead"}
      </Button>
    </form>
  )
}

import { getCurrentProfile, requireUser } from "@/lib/dal"
import { UsernameForm } from "@/components/account/username-form"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AccountPage() {
  const user = await requireUser()
  const profile = await getCurrentProfile()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="text-sm text-muted-foreground">Your name in the app and how it looks.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Username</CardTitle>
          <CardDescription>Signed in as {user.email}. Your email and password don&apos;t change.</CardDescription>
        </CardHeader>
        <CardContent>
          <UsernameForm current={profile?.full_name ?? ""} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>Light, dark, or match your device. Saved on this browser.</CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeToggle />
        </CardContent>
      </Card>
    </div>
  )
}

import { getCurrentProfile, requireUser } from "@/lib/dal"
import { UsernameForm } from "@/components/account/username-form"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { PageHeader, Section } from "@/components/ui/page"

export default async function AccountPage() {
  const user = await requireUser()
  const profile = await getCurrentProfile()

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Account" description={<span className="break-words">Signed in as {user.email}</span>} />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <Section title="Username" id="username-card" note="Shown in the app. You still sign in with your email.">
          <UsernameForm current={profile?.full_name ?? ""} />
        </Section>
        <Section title="Appearance" id="appearance" note="Light, dark, or the same as your device. Saved on this browser.">
          <ThemeToggle />
        </Section>
      </div>
    </div>
  )
}

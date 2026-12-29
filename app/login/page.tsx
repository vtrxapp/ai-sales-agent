import { EntryScreen } from "@/components/auth/entry-screen"
import { LoginForm } from "@/components/auth/login-form"
import { ErrorText } from "@/components/ui/error-text"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const { next, error } = await searchParams

  return (
    <EntryScreen
      title="Sign in"
      intro="ZvikoLabz AI Sales. Internal access only. Contact your administrator if you need an account."
    >
      <ErrorText className="mt-5">{error}</ErrorText>
      <LoginForm next={next && next.startsWith("/") ? next : "/overview"} />
    </EntryScreen>
  )
}

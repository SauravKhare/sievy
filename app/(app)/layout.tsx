import { AppShell } from '@/components/app/app-shell'
import { SessionProvider } from '@/components/auth/session-provider'
import { requireServerSession } from '@/lib/auth/server'
import { QueryProvider } from '@/lib/client/query-provider'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireServerSession()
  const user = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image ?? null,
  }

  return (
    <SessionProvider user={user}>
      <QueryProvider key={user.id}>
        <AppShell>{children}</AppShell>
      </QueryProvider>
    </SessionProvider>
  )
}

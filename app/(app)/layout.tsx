import { AppShell } from '@/components/app/app-shell'
import { SessionProvider } from '@/components/auth/session-provider'
import { StoreGate } from '@/components/store-gate'
import { StoreHydration } from '@/components/store-hydration'
import { requireServerSession } from '@/lib/auth/server'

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
      <StoreHydration userId={user.id} />
      <AppShell>
        <StoreGate userId={user.id}>{children}</StoreGate>
      </AppShell>
    </SessionProvider>
  )
}

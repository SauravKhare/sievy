import { ContentContainer } from '@/components/app/content-container'
import { Sidebar } from '@/components/app/sidebar'
import { Topbar } from '@/components/app/topbar'

export function AppShell({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="bg-card border-border/80 hidden w-60 shrink-0 border-r lg:block">
        <div className="sticky top-0 h-screen">
          <Sidebar />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <ContentContainer className={className}>{children}</ContentContainer>
      </div>
    </div>
  )
}

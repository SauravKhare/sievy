'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BriefcaseBusiness,
  Building2,
  FileText,
  LayoutDashboard,
  Settings,
} from 'lucide-react'

import { Eyebrow } from '@/components/app/eyebrow'
import { Wordmark } from '@/components/app/wordmark'
import {
  useSessionUser,
  userInitials,
} from '@/components/auth/session-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAppStore } from '@/lib/data/store'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Jobs', href: '/jobs', icon: BriefcaseBusiness },
  { label: 'Master resume', href: '/resume', icon: FileText },
  { label: 'Companies', href: '/companies', icon: Building2 },
] as const

export function Sidebar({
  onNavigate,
  className,
}: {
  onNavigate?: () => void
  className?: string
}) {
  const pathname = usePathname()
  const user = useSessionUser()
  const storeReady = useAppStore(
    (state) => state.hydrated && state.activeUserId === user.id,
  )
  const jobCount = useAppStore((state) => state.jobs.length)

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`)

  return (
    <div className={cn('flex h-full flex-col gap-1 p-4', className)}>
      <Wordmark onClick={onNavigate} className="px-2.5 py-1 text-[1.2rem]" />

      <Eyebrow className="mt-8 mb-2 px-2.5">Workspace</Eyebrow>
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex min-h-10 items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
              active
                ? 'bg-brand-soft text-brand font-medium'
                : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
            )}
          >
            <item.icon className="size-[18px]" strokeWidth={1.8} />
            <span className="flex-1">{item.label}</span>
            {storeReady && item.href === '/jobs' && jobCount > 0 ? (
              <span
                className={cn(
                  'text-2xs min-w-5 rounded-full px-1.5 py-0.5 text-center font-mono leading-none tabular-nums',
                  active
                    ? 'bg-brand/15 text-brand'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {jobCount}
              </span>
            ) : null}
          </Link>
        )
      })}

      <div className="flex-1" />

      <Link
        href="/settings"
        onClick={onNavigate}
        className={cn(
          'flex min-h-10 items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors',
          isActive('/settings')
            ? 'bg-brand-soft text-brand font-medium'
            : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
        )}
      >
        <Settings className="size-[18px]" strokeWidth={1.8} />
        Settings
      </Link>

      <div className="border-border/80 mt-3 flex items-center gap-3 border-t pt-4">
        <Avatar>
          <AvatarFallback>{userInitials(user)}</AvatarFallback>
        </Avatar>
        <span className="min-w-0">
          <strong className="block truncate text-sm font-medium">
            {user.name}
          </strong>
          <small className="text-muted-foreground block truncate text-xs">
            {user.email}
          </small>
        </span>
      </div>
    </div>
  )
}

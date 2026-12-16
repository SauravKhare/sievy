'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Menu, Plus } from 'lucide-react'

import { CommandPalette } from '@/components/app/command-palette'
import { Sidebar } from '@/components/app/sidebar'
import { UserMenu } from '@/components/app/user-menu'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

export function Topbar() {
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="bg-background/90 border-border/80 sticky top-0 z-30 border-b backdrop-blur-md">
      <div className="app-rail flex h-16 items-center gap-3">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            aria-label="Open navigation"
            className="hover:bg-muted focus-visible:ring-ring inline-flex size-10 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:outline-none lg:hidden"
          >
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <CommandPalette />

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <Button onClick={() => router.push('/jobs/new')}>
            <Plus className="size-4" />
            New job / resume
          </Button>
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

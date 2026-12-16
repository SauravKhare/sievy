import type { Metadata, Viewport } from 'next'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'

import { LegacyAuthCleanup } from '@/components/auth/legacy-auth-cleanup'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import './globals.css'

export const metadata: Metadata = {
  title: 'seewe — same experience, better light',
  description:
    'One master resume. A focused copy for every role. Tailor your resume, download an ATS-readable PDF, and keep every application in view.',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f5f0e7',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn(GeistSans.variable, GeistMono.variable)}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          forcedTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster />
          <LegacyAuthCleanup />
        </ThemeProvider>
      </body>
    </html>
  )
}

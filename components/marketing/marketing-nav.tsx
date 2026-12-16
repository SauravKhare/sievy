import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

import { Wordmark } from '@/components/app/wordmark'

export function MarketingNav() {
  return (
    <header className="landing-nav">
      <div className="landing-wrap landing-nav-inner">
        <Wordmark className="landing-wordmark" />
        <nav className="landing-nav-links" aria-label="Primary">
          <Link href="#how">How it works</Link>
          <Link href="#proof">The proof</Link>
          <Link href="/sign-in" className="landing-nav-signin">
            Sign in
          </Link>
          <Link href="/sign-up" className="landing-nav-cta">
            Start free
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </header>
  )
}

import Link from 'next/link'

import { Wordmark } from '@/components/app/wordmark'

export function MarketingFooter() {
  return (
    <footer className="landing-footer">
      <div className="landing-wrap landing-footer-inner">
        <div className="landing-footer-brand">
          <Wordmark className="landing-wordmark" />
          <p>
            Your experience, written once. A focused copy for every role. Every
            version stays yours.
          </p>
        </div>
        <nav className="landing-footer-nav" aria-label="Footer">
          <Link href="#how">How it works</Link>
          <Link href="#proof">The proof</Link>
          <Link href="/sign-in">Sign in</Link>
          <Link href="/sign-up">Start free</Link>
        </nav>
        <span className="landing-footer-meta">© 2026 Sievy</span>
      </div>
    </footer>
  )
}

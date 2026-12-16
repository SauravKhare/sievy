import { MarketingFooter } from '@/components/marketing/marketing-footer'
import { MarketingNav } from '@/components/marketing/marketing-nav'
import './landing.css'

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="landing-page">
      <MarketingNav />
      {children}
      <MarketingFooter />
    </div>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowDown, ArrowRight, Bell } from 'lucide-react'

import { ResumePaper } from '@/components/app/resume-paper'
import {
  HeroPreview,
  type HeroResumeVariant,
} from '@/components/marketing/hero-preview'
import { buildTailoredData, tailoredResumes } from '@/lib/data/fixtures'

const DESCRIPTION =
  'Write your experience once, shape a focused resume for every role, download an ATS-readable PDF, and keep every application in view.'

export const metadata: Metadata = {
  title: 'Sievy — same experience, better light',
  description: DESCRIPTION,
  openGraph: {
    title: 'Sievy — same experience, better light',
    description: DESCRIPTION,
    siteName: 'Sievy',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Sievy — same experience, better light',
    description: DESCRIPTION,
  },
}

const HERO_VARIANTS: HeroResumeVariant[] = [
  {
    company: 'Monogram',
    role: 'Backend Engineer, Payments',
    focus: 'Payments infrastructure and reliable APIs lead the summary.',
    data: tailoredResumes[1].data,
  },
  {
    company: 'Halcyon',
    role: 'Platform Engineer',
    focus: 'Developer experience and dependable infrastructure lead.',
    data: tailoredResumes[2].data,
  },
  {
    company: 'Fieldnote',
    role: 'Senior Software Engineer',
    focus: 'Product breadth and shipping across the stack lead.',
    data: buildTailoredData({
      headline: 'Senior Software Engineer',
      summary:
        'Software engineer with eight years turning ambiguous problems into dependable products. Fluent across backend services, data, and the tools teams use to ship.',
    }),
  },
]

const PROOF_DATA = tailoredResumes[1].data

const ATS_TEXT = `Jane Doe
Backend Engineer, Payments | San Francisco, CA
Email: jane@example.com
Mobile: +1 (415) 555-0148
linkedin.com/in/janedoe | github.com/janedoe | janedoe.dev

PROFILE
Backend engineer with eight years building payment infrastructure and distributed systems. Focused on correctness, idempotency, and measurable latency wins.

TECHNICAL SKILLS
Languages: TypeScript, Go, Python
Data: PostgreSQL, Redis, Kafka
Cloud: AWS, Docker, CI/CD
Practices: System Design, Testing, Microservices

EXPERIENCE
Acme | San Francisco, CA
Senior Backend Engineer | Mar 2022 - Present
- Led the redesign of the payments ledger, cutting reconciliation time from hours to under a minute.
- Built an idempotent webhook pipeline handling 4M events per day with zero double-charges.
Northwind Labs | Remote
Backend Engineer | Jan 2020 - Feb 2022
- Designed a multi-tenant API with row-level isolation used by 300+ enterprise accounts.
- Reduced p95 latency by 42 percent through targeted caching and query tuning.
Bright Labs | Berkeley, CA
Software Engineer | Jun 2018 - Dec 2019
- Shipped the first version of an internal analytics service in Go.
- Automated release pipelines, dropping deploy time from 40 to 6 minutes.

EDUCATION
Stanford University | Stanford, CA
M.S. Computer Science | Sep 2016 - Jun 2018
GPA 3.9
University of California, Berkeley | Berkeley, CA
B.S. Computer Science | Sep 2012 - May 2016
GPA 3.7

PROJECTS
Ledgerlights | github.com/janedoe/ledgerlights
Open-source double-entry ledger library with an event-sourced core.
TypeScript, PostgreSQL, Redis
Openstatus | github.com/janedoe/openstatus
Self-hosted uptime and status page monitor.
Go, Kubernetes, Terraform

CERTIFICATIONS
AWS Certified Solutions Architect | Apr 2023
Amazon Web Services
Certified Kubernetes Administrator | Aug 2022
CNCF

LANGUAGES
English (Native)
Spanish (Professional)`

const TRACKER_ROWS = [
  {
    company: 'Monogram',
    role: 'Backend Engineer, Payments',
    status: 'Interviewing',
    tone: 'interviewing',
    date: 'Jun 16',
  },
  {
    company: 'Halcyon',
    role: 'Platform Engineer',
    status: 'Heard back',
    tone: 'heard',
    date: 'Jun 15',
  },
  {
    company: 'Fieldnote',
    role: 'Senior Software Engineer',
    status: 'Applied',
    tone: 'applied',
    date: 'Jun 12',
  },
  {
    company: 'Arbor Health',
    role: 'Product Engineer',
    status: 'Saved',
    tone: 'saved',
    date: 'Jun 09',
  },
] as const

export default function LandingPage() {
  return (
    <main>
      <section className="landing-hero">
        <div className="landing-light" aria-hidden="true">
          <span className="landing-light__beam" />
          <span className="landing-light__beam landing-light__beam--narrow" />
        </div>

        <div className="landing-hero-inner">
          <div className="landing-hero-copy">
            <p className="landing-hero-kicker">
              Resume tailor and application tracker
            </p>
            <h1 className="landing-hero-title">
              <span>Same experience.</span>
              <em>Better light.</em>
            </h1>
            <p className="landing-hero-sub">
              Your experience, written down once and kept intact. Shape a
              focused version for each role without changing the facts, then
              download a clean, text-based PDF built for both people and
              screening software.
            </p>
            <div className="landing-hero-actions">
              <Link href="/sign-up" className="landing-btn landing-btn--light">
                Start free
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <a href="#how" className="landing-btn landing-btn--quiet">
                See how it works
                <ArrowDown className="size-4" aria-hidden="true" />
              </a>
            </div>
            <p className="landing-hero-notes">
              <span>Source stays untouched</span>
              <span>ATS-readable PDF</span>
              <span>Private by default</span>
            </p>
          </div>

          <HeroPreview variants={HERO_VARIANTS} />
        </div>
      </section>

      <section className="landing-thesis">
        <div className="landing-wrap">
          <p className="landing-label">Why tailor</p>
          <div className="landing-thesis-grid">
            <h2 className="landing-thesis-title">
              One resume can&apos;t speak to <em>every role.</em>
            </h2>
            <div className="landing-thesis-copy">
              <p>
                The same experience can sound routine in one job description and
                exactly right in another.
              </p>
              <p>
                Sievy holds your complete experience in one place, then helps
                you shape a focused copy for each role. You change the emphasis.
                You never change the facts.
              </p>
            </div>
          </div>

          <dl className="landing-thesis-facts">
            <div>
              <dt>Your source</dt>
              <dd>Stays exactly as you wrote it.</dd>
            </div>
            <div>
              <dt>Each copy</dt>
              <dd>Edited for the role, saved in versions.</dd>
            </div>
            <div>
              <dt>Every download</dt>
              <dd>Text-based PDF, readable by any ATS.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="how" className="landing-how">
        <div className="landing-wrap">
          <div className="landing-how-head">
            <div>
              <p className="landing-label">How it works</p>
              <h2 className="landing-section-title">
                From your full experience
                <br />
                to a PDF <em>for this role.</em>
              </h2>
            </div>
            <p className="landing-section-lede">
              Start with what you have already done, then shape it around the
              job in front of you. Three steps, and the original stays where you
              left it.
            </p>
          </div>

          <ol className="landing-steps">
            <li className="landing-step">
              <span className="landing-step-num" aria-hidden="true">
                01
              </span>
              <h3 className="landing-step-title">
                Put your experience in one place.
              </h3>
              <div className="landing-step-body">
                <p>
                  Start from an existing PDF or fill in your roles, projects,
                  and skills. This is your complete record. Tailoring never
                  touches it.
                </p>
                <p className="landing-step-meta">
                  Master resume · import or start fresh
                </p>
              </div>
            </li>
            <li className="landing-step">
              <span className="landing-step-num" aria-hidden="true">
                02
              </span>
              <h3 className="landing-step-title">Tailor a copy to the role.</h3>
              <div className="landing-step-body">
                <p>
                  Paste the job description beside your resume. Move the
                  relevant work forward, trim what does not fit, and watch the
                  page update as you type. Every role gets its own copy, with
                  earlier versions kept.
                </p>
                <p className="landing-step-meta">
                  Tailoring editor · live preview and skill gaps
                </p>
              </div>
            </li>
            <li className="landing-step">
              <span className="landing-step-num" aria-hidden="true">
                03
              </span>
              <h3 className="landing-step-title">Download. Then keep track.</h3>
              <div className="landing-step-body">
                <p>
                  Export a clean, text-based PDF and the role moves to applied.
                  Follow-ups, interviews, contacts, and notes stay with the job
                  from there.
                </p>
                <p className="landing-step-meta">
                  PDF download · status timeline and follow-ups
                </p>
              </div>
            </li>
          </ol>
        </div>
      </section>

      <section id="proof" className="landing-proof">
        <div className="landing-wrap">
          <div className="landing-proof-head">
            <div>
              <p className="landing-label landing-label--gold">The proof</p>
              <h2 className="landing-proof-title">
                One page. <em>Two readers.</em>
              </h2>
            </div>
            <p className="landing-proof-lede">
              A person skims for signal. Screening software looks for plain
              text. The same tailored resume is built for both, and the preview
              you edit is the document you download.
            </p>
          </div>

          <div className="landing-proof-grid">
            <figure className="landing-proof-figure">
              <figcaption className="landing-figure-cap">
                <span>As a person sees it</span>
                <em>Visual</em>
              </figcaption>
              <div className="landing-proof-paper-wrap">
                <ResumePaper
                  data={PROOF_DATA}
                  className="landing-proof-paper"
                />
              </div>
            </figure>

            <figure className="landing-proof-figure">
              <figcaption className="landing-figure-cap">
                <span>As a parser reads it</span>
                <em>ATS text</em>
              </figcaption>
              <div className="landing-ats-panel">
                <div
                  className="landing-ats-scroll"
                  tabIndex={0}
                  role="region"
                  aria-label="Extracted ATS text"
                >
                  <pre className="landing-ats-text">{ATS_TEXT}</pre>
                </div>
                <p className="landing-ats-caption">
                  Plain text, extracted from the PDF
                </p>
              </div>
            </figure>
          </div>

          <ul className="landing-proof-notes">
            <li>Selectable, real text</li>
            <li>Single column, no image layers</li>
            <li>Same document for preview and PDF</li>
          </ul>
        </div>
      </section>

      <section className="landing-track">
        <div className="landing-wrap landing-track-grid">
          <div className="landing-track-copy">
            <p className="landing-label">After you send it</p>
            <h2 className="landing-section-title">
              The application doesn&apos;t end at <em>download.</em>
            </h2>
            <p className="landing-track-lede">
              Sievy moves the role to applied the moment you download your PDF,
              then keeps the rest in one place. Status changes, interviews,
              contacts, attachments, and follow-up dates stay with the job.
            </p>
            <ul className="landing-track-points">
              <li>A status timeline that keeps every change and note.</li>
              <li>Interviews, contacts, and attachments for each role.</li>
              <li>Follow-up dates, so nothing waits on memory.</li>
            </ul>
          </div>

          <div
            className="landing-ledger"
            role="group"
            aria-label="Example application tracker"
          >
            <div className="landing-ledger-head">
              <span className="landing-ledger-heading">Applications</span>
              <span className="landing-ledger-count">4 roles in motion</span>
            </div>
            <ul className="landing-ledger-list">
              {TRACKER_ROWS.map((row) => (
                <li key={row.company} className="landing-ledger-row">
                  <div className="landing-ledger-role">
                    <strong>{row.company}</strong>
                    <span>{row.role}</span>
                  </div>
                  <span
                    className={`landing-status landing-status--${row.tone}`}
                  >
                    {row.status}
                  </span>
                  <span className="landing-ledger-date">{row.date}</span>
                </li>
              ))}
            </ul>
            <div className="landing-ledger-next">
              <span className="landing-ledger-next-icon" aria-hidden="true">
                <Bell className="size-3.5" />
              </span>
              <div className="landing-ledger-next-copy">
                <span>Next follow-up</span>
                <strong>Monogram · Backend Engineer</strong>
              </div>
              <span className="landing-ledger-next-when">Thu</span>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-close">
        <div className="landing-wrap landing-close-inner">
          <p className="landing-label landing-label--gold">
            Start where you are
          </p>
          <h2 className="landing-close-title">
            <span>Your next role deserves</span>
            <em>your best version.</em>
          </h2>
          <p className="landing-close-sub">
            Start with the resume you already have. Sievy helps you show it in
            the right light, then keeps every application in view.
          </p>
          <div className="landing-close-actions">
            <Link href="/sign-up" className="landing-btn landing-btn--light">
              Start free
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/sign-in" className="landing-btn landing-btn--quiet">
              Sign in
            </Link>
          </div>
          <p className="landing-close-note">
            Written once. Shaped for every role.
          </p>
        </div>
      </section>
    </main>
  )
}

# seewe — Development Plan

Companion to `PLAN.md`, `DATABASE.md`, and `UI.md`.

## How to use this document

The work is split into numbered phases. Each phase is self-contained and can be
resumed on its own. To continue work, tell the agent which phase to start, for
example "start Phase 1.5" or "resume Phase 1.5, step 4".

Status markers: `[x]` done, `[ ]` not started, `[~]` in progress.

Phases:

- **Phase 0 — Foundation** (done)
- **Phase 1 — Static UI with demo data** (done)
- **Phase 1.5 — Polish and stabilize** (next)
- **Phase 2 — Backend: data, auth, storage, PDF**
- **Phase 3 — Hardening and deploy**

## Locked decisions

- Single Next.js app at the repo root. Docs live in `docs/`.
- Tailwind utilities with shadcn/ui primitives, themed through CSS variables
  (light and dark). Tokens come from `UI.md`.
- Local data phase: Zustand store persisted to localStorage, accessed through
  `lib/data/repository.ts`. After the auth foundation it is keyed per
  authenticated user (`seewe-store:<userId>`); new accounts start with an empty
  workspace. The legacy shared `seewe-store` key is left untouched and is not
  associated with new accounts. Server-owned data replaces this in Phase 2.4.
- All routes are clickable in Phase 1 and Phase 1.5.
- Auth: email + password with Better Auth + Drizzle + PostgreSQL (implemented in
  Phase 2.0). Social providers, email verification, password reset, and account
  deletion are deferred; email verification and password reset require a mail
  provider before production launch.
- No LLM anywhere in the MVP. Job skills are entered manually.
- Database: **Postgres on Neon** in production; local PostgreSQL (`ceewe`
  database, `ceewe_app` role) via `DATABASE_URL` for development. **No
  Docker/Compose/MinIO files in the repo** — the local database is user-managed.
  No connection strings are hardcoded in source or docs.
- File storage: **documents** (resume PDFs, attachments) go to **Cloudflare R2**
  in production and to the **local filesystem** in development. **Images and
  video** (marketing assets and user media) go to **Cloudinary**.
- Isolation: for future server-owned application tables, Postgres **RLS** per
  user keyed to a transaction-scoped GUC (`app.current_user_id`), with a scoped
  app role without `BYPASSRLS`. This is **not yet implemented** because resume,
  job, and company data still live in the browser-local repository (Phase 2.4).
  Better Auth tables live in the dedicated `auth` schema and are not RLS-scoped.
- PDF: **`@react-pdf/renderer`**, server-side in Phase 2 (client-side preview
  already works in Phase 1.5).
- ESLint and Prettier from Phase 0. Vitest arrives in Phase 2.
- Security is built in as features land, not bolted on: validation at every
  boundary, security headers, generic auth errors, upload checks.

## Target structure

```
seewe/
  docs/            PLAN.md, DATABASE.md, UI.md, DEVELOPMENT.md
  app/
    layout.tsx  globals.css
    (marketing)/                # nav, footer, landing page
    (auth)/                     # sign-in, sign-up
    onboarding/page.tsx         # master resume builder + gate
    (app)/
      layout.tsx                # shell
      dashboard/page.tsx
      jobs/page.tsx  jobs/new/page.tsx  jobs/[id]/page.tsx
      editor/[id]/page.tsx  editor/new/page.tsx
      resume/page.tsx  companies/page.tsx  settings/page.tsx
    api/auth/[...all]/route.ts  # Better Auth GET/POST handler
  components/
    ui/            # shadcn primitives
    app/ auth/ marketing/ dashboard/ jobs/ editor/ onboarding/ resume/
    settings/ companies/
    store-hydration.tsx  store-gate.tsx  theme-provider.tsx
  lib/
    types.ts       # domain types mirroring DATABASE.md
    constants.ts   # labels and ordering maps
    format.ts  id.ts  resume.ts  tailoring.ts  utils.ts
    env.server.ts  # validated server-only environment
    auth/          # better-auth config, client, server session/redirect helpers
    data/          # per-user local repository.ts (seam), store.ts, fixtures.ts
    db/            # Drizzle client + schema/auth.ts + schema/index.ts
    storage/       # Phase 2.5: StoragePort + fs/r2 drivers
    media/         # Phase 2: Cloudinary helpers
    pdf/           # Phase 2: @react-pdf/renderer ATS document
    validation/    # Phase 2: zod schemas
  drizzle/         # Phase 2: generated migrations
  scripts/seed.ts  # Phase 2: dev seed from fixtures
  proxy.ts         # Next 16 request interception (formerly middleware)
```

Tech baseline: Next.js 16.4, React 19.3, Tailwind 4.3, shadcn 4 (base-ui),
TypeScript 5.7, pnpm 11, Zustand 5. Phase 2 adds Drizzle, `postgres.js`,
better-auth, `@aws-sdk/client-s3`, `@react-pdf/renderer`, `zod`, and Vitest.

---

## Phase 0 — Foundation

**Status: done.**

- [x] 0.1 Init git at the repo root and add `.gitignore`.
- [x] 0.2 Create `docs/` and move `PLAN.md`, `DATABASE.md`, `UI.md` into it.
- [x] 0.3 Promote the v0 scaffold to the repo root. The generated demo is
      archived as `seewe-ui-specification.zip` and is not tracked in git.
- [x] 0.4 `pnpm install`, add zustand, next-themes, geist, eslint, prettier.
- [x] 0.5 Map UI.md tokens to Tailwind and shadcn CSS variables, add Geist Sans
      and Geist Mono, wire dark mode with next-themes.
- [x] 0.6 ESLint, Prettier, strict typecheck, and scripts: `dev`, `build`,
      `start`, `lint`, `format`, `format:check`, `typecheck`. Removed
      `ignoreBuildErrors`.
- [x] 0.7 Add shadcn primitives.
- [x] 0.8 Domain types and enums in `lib/types.ts`, including `TailoredResumeData`.
- [x] 0.9 Repository interface, fixtures (Jane Doe seed), and the Zustand store.
- [x] 0.10 Verify `pnpm lint`, `pnpm typecheck`, and `pnpm build` pass.

Done when the app builds, lints, and typechecks, and the seed data and repository
are importable.

---

## Phase 1 — Static UI with demo data

**Status: done.** Every route is clickable and interactive against the local
store. No backend. Commits `b8f892c` … `ab7e64e`.

- [x] 1.1 Shared components: StatusPill, StatCard, Panel, SectionLabel,
      EmptyState, Skeleton, toast helpers, ATS parse panel, ResumePaper,
      SortableList, BulletListEditor, SkillsEditor, Combobox, SelectField,
      SegmentedControl, Field.
- [x] 1.2 Layouts: marketing nav + footer, auth layout, `(app)` shell (Sidebar +
      Topbar) with the initial auth gate (later replaced by Better Auth in Phase
      2.0), plus `proxy.ts` (Next 16 renamed the `middleware` convention to
      `proxy`).
- [x] 1.3 Landing page with the `AtsParsePanel` (Visual / ATS toggle).
- [x] 1.4 Auth: temporary client-side sign-in and sign-up (removed and replaced
      by Better Auth in Phase 2.0).
- [x] 1.5 Onboarding: master resume builder with add/edit/remove/reorder for
      items and bullets, plus the tailoring gate.
- [x] 1.6 Dashboard: status cards, follow-ups due, recent applications.
- [x] 1.7 Jobs list: table, search, filters, sort, row actions, empty state.
- [x] 1.8 Job detail: header, status timeline, status-change dialog, tabs for
      overview/interviews/contacts/attachments.
- [x] 1.9 New-job wizard: four-step flow ending in download and marked applied.
- [x] 1.10 Tailoring editor: three panes, master visibility and reorder,
      editable copy, JD box, gap panel, ATS toggle, versions, download stub.
- [x] 1.11 Master resume view, Companies, Settings.
- [x] 1.12 Responsive (to 360px), accessibility, and copy pass.
- [x] 1.13 Confirm the seed dataset fills every screen; add an empty-state toggle.
- [x] 1.14 Archive the generated demo, final lint, typecheck, build.

Done when a user can go landing to sign-in to onboarding to dashboard, add a
job, tailor a resume, and download, all against local data.

**Known rough edges carried into Phase 1.5** (found in review): store hydration
races stale component state, downloads still toast instead of producing a file,
standalone tailoring is unreachable, save and download both create versions, the
desktop table rows are not keyboard accessible, the ATS panel shows a fabricated
"98% readable" score, and several onboarding completeness checks pass on empty
items. These are enumerated below.

---

## Phase 1.5 — Polish and stabilize

Goal: the same product, but flawless against local data — no broken routes, no
lying controls, a real PDF download, and a consistent, readable UI. No backend.

### 1.5.1 Correctness and data integrity

- [x] `useHydrated()` hook and a `StoreGate` that renders skeletons until the
      persisted store has rehydrated. Fix the stale `useState` initializers in
      `EditorPage` and `NewJobWizard` that read the seed before hydration.
- [x] Real download: a shared `AtsDocument` built with `@react-pdf/renderer`,
      rendered in the browser with `pdf().toBlob()`. Replace the toast stubs in
      the editor, job detail, attachments panel, and wizard.
- [x] Standalone tailoring: a `/editor/new` route and a job-less `EditorPage`.
      Point the dashboard's "Tailor a resume without a job" at it.
- [x] Decouple save from download in the wizard: "Save as draft" creates/updates
      a `saved` job; only the download step marks it `applied`. Stop repeated
      Save clicks from creating duplicate versions.
- [x] `deleteJob` also removes the job's `tailored` rows.
- [x] Normalize `jobUrl`: prefix `https://` only when no scheme is present, and
      allow http/https only.
- [x] Enforce the master-first gate at every Tailor entry point; redirect to
      `/onboarding` when the master is empty.

### 1.5.2 Onboarding

- [x] Completeness checks require real fields (e.g. title + company), not item
      count, so empty cards do not mark a section done.
- [x] Prune empty, untouched items when leaving a section.
- [x] Replace the fake "Saved just now" header with a real autosave indicator.
- [x] Add Back/Next navigation between sections; keep "Save and continue" within
      reach on long sections.

### 1.5.3 Tailoring editor fidelity (UI.md 5.8)

- [x] Per-item drag reorder inside each section; section-level order stays.
- [x] A "Removed" tray with restore markers for removed items.
- [x] The gap panel distinguishes required from optional job skills.

### 1.5.4 Auth UI

- [x] Email + password forms only (social buttons and demo-credential banners
      removed).
- [x] Password show/hide, confirm-password match, generic auth errors.
- [x] All temporary client-side auth helpers and static identities were removed
      in Phase 2.0.

### 1.5.5 UX, accessibility, readability

- [x] `loading.tsx`, `error.tsx`, `not-found.tsx`, and skeletons.
- [x] Keyboard-accessible table rows (replace `<tr onClick>` with links/buttons).
- [x] Focus rings on filter pills; raise body copy toward 14px.
- [x] Top-bar search becomes a `⌘K` command palette over jobs and companies.
- [x] Mobile single-pane editor (Master / Tailored / JD), sticky action bar, and
      an unsaved-changes guard.
- [x] Theme toggle in the user menu.
- [x] Marketing honesty: remove the fabricated "98% readable" score, the dead
      `#pricing` link, and the "No credit card required" claim. Fix anchors.
- [x] Hide the dev-only demo toggles in Settings behind an environment flag
      (`NEXT_PUBLIC_ENABLE_DEMO_TOOLS`).

Done when every route and control does what it says, the core loop produces a
real PDF, and the app passes lint, typecheck, and build with no known rough
edges.

---

### 1.5.6 Homepage redesign, PDF parity + preview

- [x] Rewrite `app/(marketing)/page.tsx` to full v2 structure (Hero, Problem, Solution, Tracking, How it works) matching `seewe-v2-homepage/app/page.tsx`. Only homepage touched; v2 is read-only reference.
- [x] Add `compact?: boolean` (default false) to `ResumePaper` and `AtsParsePanel`. Landing uses compact (trim summary, limit to first experience + max 2 bullets, hide projects/certs/languages where specified).
- [x] Tweak `MarketingNav`/`MarketingFooter` to match v2 style; preserve links (`#product`, `#how`, Sign in/Start free); no rotate on hero panel; keep word count caption; minimal landing-only CSS in `globals.css`.
- [x] PDF parity: update `lib/resume.ts` formatting (experience: company,title order; meta `range | location`; education: degree,school with comma). Update `lib/pdf/ats-document.tsx` spacing/styles to match `Saurav_Khare_Resume_2026.pdf`.
- [x] Live editing preview: Visual mode shows an editable pane beside a live `ResumePaper` preview on wide screens (stacked on narrow ones); the PDF iframe stays an optional export preview only. Fixes the "edit looks empty/out of scope" issue.
- [x] Update `docs/PLAN.md`, `docs/UI.md`. Verify `pnpm lint`, `pnpm typecheck`, `pnpm build`.

### 1.5.7 Reference template parity (single column, Liberation Serif)

- [x] Font: bundle Liberation Serif (metric clone of the `resume_template.pdf`
      face) at `public/fonts/liberation-serif-*.ttf`; register it in `globals.css`
      (replace EB Garamond `@font-face`) and in `lib/pdf/ats-document.tsx`. The
      renderer resolves fonts from `public/fonts` in the browser and from
      `process.cwd()/public/fonts` on the server, so Phase 2 `renderToBuffer` works.
- [x] Layout: flatten `buildResumeVisual` to a single-column `sections[]` with a
      structured `header`; drop the two-column balancing (`balanceColumns`,
      `sectionWeight`, `ANCHOR_LEFT`, `MOVABLE`). Entries are two rows (bold lead +
      right-aligned value; italic sub + right-aligned value), matching the template.
- [x] Inline emphasis: add `lib/rich-text.ts` (`parseRichText`, `richTextToPlain`)
      parsing `**bold**` in summary, bullets, and lines; shared by both renderers.
- [x] Header config: add `headerFields` (`HeaderFieldVisibility`) to `Resume` and
      `TailoredResumeData`; a compact `HeaderFieldsControl` popover in the tailoring
      editor and onboarding preview toggles headline/location/phone/email/links.
- [x] Education location: add `location` to `Education` / `TailoredEducation`,
      fixtures, and `tailoredFromMaster`.
- [x] Disable react-pdf hyphenation (`registerHyphenationCallback`) so wrapping
      matches the template; tuned sizes/spacing to fit one A4 page.
- [x] Temporary client-side login added in Phase 1 (later removed in Phase 2.0
      when Better Auth became the only authentication provider; no fixed demo
      account remains).
- [x] Verified against `resume_template.pdf` via `renderToBuffer` + `pdftoppm`
      pixel comparison; `pnpm lint`, `pnpm typecheck`, `pnpm build` green.

### 1.5.8 Design system, intuitive editing, and PDF import

Goal: a consistent Vercel-like surface, human-friendly inputs, and a first-run
import path. No backend.

- [x] **Design tokens**: refresh the palette (`canvas #FCFCFC`, `muted #6E6E6E`,
      `hairline #EBEBEB`; dark `canvas #000000`, `surface #0A0A0A`, `ink #EDEDED`).
      Unify radius to one scale (controls/cards 8px, overlays 10px) and drop the
      `text-xs` override so base-ui primitives and app components agree. Remove the
      landing-only gradient.
- [x] **Date pickers**: add `react-day-picker` with a themed `Calendar`; add
      `MonthYearPicker` (resume dates) and `DatePicker` (tracking dates). Replace
      every native `type="month"` / `type="date"` / `type="datetime-local"` input.
- [x] **Markdown editing**: add `lib/markdown.ts` (bold, italic, underline,
      links, bullet/ordered lists) and `components/app/markdown-editor.tsx`
      (toolbar + Write/Preview). `ResumePaper` and the PDF share the parser.
- [x] **Content model**: experience entries store a freeform markdown
      `description` (bullets are `- ` lines) instead of a `bullets` array. Store
      version bumped to 2 with a migration from `bullets`.
- [x] **Skills**: rewrite `SkillsEditor` — bulk add, optional categories
      (suggested + custom), grouped display, and a reusable library surfaced in the
      tailoring editor. Uncategorized skills render as a plain line, not "Core".
- [x] **PDF parity**: `AtsDocument` renders the same markdown blocks, links, and
      emphasis; the exported PDF stays real, selectable text. Removed the leftover
      `lib/rich-text.ts` and ATS-text references.
- [x] **PDF import**: client-side extraction with `pdfjs-dist` and a heuristic
      parser (`lib/resume-import.ts`); `/resume/import` reviews parsed fields before
      filling the master. `/onboarding` redirects there.
- [x] Verified `pnpm lint`, `pnpm typecheck`, `pnpm build`, and a browser pass
      over the editor, date pickers, skills, and PDF import.

### 1.5.9 Cohesive UI and reusable components

Goal: one consistent surface. No card-in-card, one type/case convention, and
shared primitives instead of per-screen markup.

- [x] **Primitives**: add `Section` (top rule + optional enable switch +
      collapse), `Field` (auto `htmlFor`/`aria-describedby`, fixes all forms),
      `FieldGrid`, `RepeatableList`/`RepeatableItem`, `ToggleRow`, `DataList`/
      `DataListRow`, `FormDialog`, `PreviewAside`, `Eyebrow`, `Wordmark`,
      `SkillsField`. Removed `Panel`, `SectionLabel`, `HeaderFieldsControl`,
      `StatCard`, and unused `ui/*` primitives (`card`, `progress`, `checkbox`,
      `scroll-area`, `separator`, `select`).
- [x] **Master editor**: rebuilt on the primitives. Sections are toggleable
      (`sectionVisibility` on `Resume`, threaded through `tailoredFromMaster`),
      header show/hide toggles are inline in the Headline/Contact sections, and
      markdown editing applies to Summary, Experience, and Projects.
- [x] **Tailoring editor**: rebuilt on the same primitives; shared `SkillsField`;
      no nested cards.
- [x] **App-wide**: dashboard uses a divided stat band and flat sections; jobs,
      job detail + panels, wizard, companies, and settings dropped card wrappers and
      use `PageHeading`/`Section`/`FormDialog`; the shell uses one wordmark and a
      `max-w-6xl` content width.
- [x] **Type/case**: sentence case for headings, labels, and buttons; uppercase
      reserved for sparse `Eyebrow` labels; one `text-2xs` micro size.
- [x] **A11y**: labels associated across every form, keyboard reordering in
      `SortableList`, `focus-visible` on the remaining custom controls.

### 1.5.10 Editor width, company pages, and wizard save

- [x] **Company pages**: replaced the company add/edit dialog with dedicated
      routes (`/companies/new`, `/companies/[id]/edit`) built from `CompanyForm`
      (`PageHeading` + `Section` + `Field`). Small, quick items (attachments,
      contacts, interviews, status) stay as `FormDialog` popups for consistency.
- [x] **Editor width**: the master and tailoring editors use equal halves
      (`lg:grid-cols-2`), and `ContentContainer` widens editor routes
      (`/editor`, `/resume`, `/jobs/new`) to `max-w-[1400px]` while other pages keep
      `max-w-6xl`. The topbar aligns to the same width. The preview rail scrolls
      within the viewport.
- [x] **Wizard final step**: added a **Save** action (saves the job and tailored
      version as a draft, not applied) beside **Download and mark applied**, and
      constrained the preview to `max-w-md` beside the actions.

### 1.5.11 Polish, currency, and template parity

- [x] **Template parity**: matched the reference PDF exactly at the font level —
      body `10.3pt`, company `10.5pt` bold, title `10pt` italic, dates italic,
      headings `11.5pt`, links `9.6pt`, line rhythm `1.36`. Added `Mobile:` /
      `Email:` labels, switched the date separator to `-`, moved Skills before
      Experience in the default order, formatted cert/education dates, and verified
      with a render-and-diff (template vs export at 150 DPI).
- [x] **Currency**: added `CurrencySelect` + `CurrencyInput` (locale default,
      override per job), grouped digits, `Intl` formatting, and removed the
      hardcoded `USD`. Salary, expected salary, and the detail view are currency
      aware.
- [x] **Design system**: introduced a violet brand accent (`#6E56CF` light /
      `#9B8AFB` dark), soft shadow scale, `rounded-xl` surfaces + `bg-grid`
      backdrop, and `Surface`/`StatCard`/`CompanyAvatar`/`LogoMark` primitives.
      Status pills are now tinted. Applied across the dashboard (KPI cards,
      pipeline strip, avatars), shell, editors (preview hero), lists, settings,
      auth, and marketing (accent glow + gradient word).
- [x] Verified `pnpm format:check`, `pnpm typecheck`, `pnpm lint`, `pnpm build`,
      and a light/dark browser pass.

### 1.5.12 Card-per-section layout and clutter reduction

- [x] `Section` now renders as its own surface card (header + body, no top
      rules); removed the outer `Surface` wrappers in the master editor, tailoring
      editor, and settings so cards never nest.
- [x] Master editor: page heading with Import action, compact sticky section
      rail, no section descriptions or `Required` badges, and compact toggle chips
      for header fields.
- [x] Dashboard: removed the pipeline strip (redundant with the KPI cards).
- [x] Wizard: split Details into Role / Compensation / Notes cards.
- [x] Job detail panels render as cards; settings sections are separate cards.

### 1.5.13 Skill matching fix

- [x] Added `skillKeys`/`skillsMatch` (`lib/skills.ts`): lowercase, drop
      parenthetical qualifiers, strip punctuation while keeping `+`/`#`, treat a
      trailing `js` as optional, and map common aliases (TS, JS, K8s, Golang,
      Postgres). `React`/`React.js`/`ReactJS` and `Next.js`/`Next.js (App Router)`
      now match.
- [x] `computeGaps` uses the matcher in both directions and dedupes near
      duplicates, so a skill visible in the resume is no longer reported missing.
- [x] Dedupe on add uses the same matcher (`ensureSkill`, tailoring and wizard
      `addSkill`, import commit, library options), so the catalog no longer
      accumulates near-duplicate skills.
- [x] Verified with an assertion table and an end-to-end wizard check (`TS` vs
      master `TypeScript` reports covered).

## Phase 2 — Backend: data, auth, storage, PDF

Goal: replace the local store with Postgres behind the same repository
interface, add real authentication and file storage, and generate ATS PDFs
server-side.

The authentication foundation (2.0) is implemented. Server-owned application
data (2.4) remains the next backend project; until it lands, resume/job/
company data is browser-local demo data and is not covered by server-side
ownership checks.

### 2.0 Authentication foundation — done

- [x] **Stack**: `better-auth` 1.7.30, `@better-auth/drizzle-adapter`,
      `drizzle-orm`, `postgres` (postgres.js), `drizzle-kit` (migrations only),
      `dotenv` (loads `.env.local` for `drizzle.config.ts`). No Prisma and no
      custom hashing/session code.
- [x] **Server-only config**: `lib/env.server.ts` validates `DATABASE_URL`,
      `BETTER_AUTH_SECRET` (32+ chars), `BETTER_AUTH_URL`, and
      `NEXT_PUBLIC_APP_URL`; no secret is exposed to the client.
- [x] **Database client**: `lib/db/index.ts` creates a cached `postgres.js` +
      Drizzle client with `prepare: false` so the same configuration works with
      local PostgreSQL and Neon's pooled endpoint.
- [x] **Dedicated `auth` schema**: Better Auth generated
      `lib/db/schema/auth.ts` through the official CLI
      (`auth@latest generate`), containing `auth.user`, `auth.account`,
      `auth.session`, `auth.verification`, and `auth.rate_limit`. Relations are
      included. Future application tables stay in `public`.
- [x] **Migrations**: reviewed SQL in
      `drizzle/0000_auth_foundation.sql` generated with `drizzle-kit generate`
      and applied with `drizzle-kit migrate` using the `ceewe_app` role on the
      local `ceewe` database. No `push` command is used. `DATABASE_URL_UNPOOLED`
      (when set) is used for migrations, otherwise `DATABASE_URL`; the runtime
      client always uses `DATABASE_URL`. Migration scripts: `db:generate`,
      `db:migrate`. The existing `homepage` database was not touched.
- [x] **Better Auth config** (`lib/auth/auth.ts`): Better Auth with the Drizzle
      adapter, `provider: 'pg'`, `schemaName: 'auth'`, explicit schema, app name
      `Ceewe`, base URL, secret, trusted origin, 7-day sessions with daily
      rolling updates, and `nextCookies()`.
- [x] **Email/password**: enabled with password length 8–128. Auto sign-in on
      registration is disabled; with email verification also disabled, Better
      Auth returns the same success response for new and already-registered
      emails, so sign-up does not reveal whether an account exists. New users
      sign in explicitly before a session is created.
- [x] **Rate limiting**: DB-backed (`auth.rate_limit`), enabled in development
      and production. Global 100 requests/60s; `/sign-in/email` and
      `/sign-up/email` limited to 5 requests/60s per client key. This is shared
      storage, not an in-memory limiter; production must still configure the IP
      header/trusted-proxy behavior for its host (see production prerequisites).
- [x] **Better Auth handler + client**: `app/api/auth/[...all]/route.ts` uses
      `toNextJsHandler(auth)`; `lib/auth/auth-client.ts` uses
      `createAuthClient()` from `better-auth/react` with no hardcoded base URL.
- [x] **Server identity seam**: `lib/auth/server.ts` exposes
      `getServerSession()` (via `auth.api.getSession({ headers })`) and
      `requireServerSession()`. `(app)/layout.tsx` is an async Server Component
      that redirects unauthenticated requests, then passes the verified user to
      `SessionProvider`. `(auth)/layout.tsx` redirects authenticated users to
      `/dashboard`. `proxy.ts` uses Better Auth `getSessionCookie` only for the
      optimistic early redirect and is not the authorization boundary.
- [x] **Client auth flows**: `components/auth/auth-form.tsx` uses
      `authClient.signUp.email` / `authClient.signIn.email`; sign-up includes
      Name, email, password, confirm password with client usability checks and
      server-authoritative Better Auth validation. Sign-up success routes to
      `/sign-in?registered=1`; sign-in redirects to a sanitized same-origin
      `next` path, `/onboarding` after fresh registration, or `/dashboard`.
      Auth errors are generic (no raw provider/database messages, no email
      enumeration on sign-in). Sign-out uses `authClient.signOut` and redirects
      to `/sign-in`.
- [x] **Removed entirely**: `lib/auth/fake-auth.ts`, fixed demo credentials,
      client-side cookie writes, localStorage account/password storage, the
      old `seewe_session=signed-in` cookie check, `DEMO_USER`, exported
      `USER_ID = 'user_demo'`, Delete account UI, and demo-data reset tools.
      `LegacyAuthCleanup` removes only the obsolete `seewe_account`
      localStorage key and expires the obsolete `seewe_session` cookie; it never
      reads them for auth and never touches `seewe-store`.
- [x] **Per-user local workspace**: the existing Zustand/localStorage
      architecture remains, but the store is now keyed `seewe-store:<userId>`
      for the server-verified Better Auth user. New accounts get an empty
      workspace (no seeded resume, jobs, companies, or tailored versions). The
      legacy `seewe-store` key is left untouched and is not loaded or attached
      to new accounts. `StoreGate`/`StoreHydration` are scoped by the verified
      user id; existing app data is not silently migrated or deleted.
- [x] **Profile/settings**: sidebar, account menu, and Settings use the real
      session user (name, email, initials). Settings can update `name` through
      `authClient.updateUser`; email is read-only. Delete account and demo data
      tools were removed; Privacy and data copy states current local-data
      limits truthfully.
- [x] **Docs and secrets hygiene**: `.env.example` contains placeholders only;
      `.env.local` is gitignored; local credentials notes and old docs no longer
      contain usable demo credentials or DB connection strings. Server-only
      files are not imported by client components; no test framework was added
      in this phase (testing/QA is a separate deferred phase).

### 2.1 Configuration and secrets

- [x] `.env.example` with placeholders only; `.env.local` gitignored. No secrets
      in the repo or in docs.
- [x] Runtime config module (`lib/env.server.ts`) reading and validating server
      environment variables. Manual validation is used instead of adding zod for
      this phase.
- [x] Local database uses `DATABASE_URL` with the dedicated `ceewe_app` role and
      `ceewe` database (no hardcoded credentials). Production: Neon pooled URL
      in `DATABASE_URL`, optional direct URL in `DATABASE_URL_UNPOOLED` for
      migrations.
- [x] `.data/` and `seewe-ui-specification.zip` are gitignored.

### 2.2 Database and RLS (future application data)

- [x] Drizzle client (`lib/db/index.ts`) over pooled `postgres.js`
      (`prepare: false`) and the generated Better Auth schema in the `auth`
      schema; migrations with `drizzle-kit generate` / `migrate`.
- [ ] Application domain schema in `public` per `DATABASE.md` (resumes, jobs,
      companies, etc.); generate and review its migration.
- [ ] `app_current_user_id()` reading the `app.current_user_id` GUC; `withUser`
      helper that runs each repository query in a transaction using
      `set_config('app.current_user_id', $1, true)` (or equivalent explicit
      ownership scoping).
- [ ] RLS policies on every user-owned application table, app role without
      `BYPASSRLS`, and an idempotent RLS policy script. Not yet implemented
      because no application tables exist server-side.

### 2.3 Authentication (remaining items)

- [ ] Email verification and password recovery/reset with a mail provider
      (production launch prerequisite; currently disabled).
- [ ] Account deletion flow (removed from Settings for now).
- [ ] Account settings for email changes, password changes, and connected
      accounts/providers.
- [ ] `zod` (or equivalent) validation at future custom server boundaries;
      current auth endpoints are validated by Better Auth, env is validated by
      `lib/env.server.ts`.

### 2.4 Repository and screens — future server-owned data (not started)

This is a separate project after the auth foundation. No item here is
implemented by Phase 2.0, and no current screen uses a server data API.

- [ ] Define Drizzle schemas in `public` for server-owned master resumes and
      sections, companies, job applications, status history, interviews,
      contacts, attachments, tailored versions, and related tables per
      `DATABASE.md`.
- [ ] Enforce ownership on every server operation using the verified Better
      Auth session user id from `auth.api.getSession`; never accept a user id
      from the browser as identity. Add explicit `userId` ownership predicates
      and/or Postgres RLS with the GUC helper; test cross-user isolation.
- [ ] Implement the server `Repository` and/or Server Actions / API route
      handlers. Each protected operation must validate the session and ownership
      independently and return generic errors without leaking internals.
- [ ] Move screens off `useAppStore` (dashboard, jobs, job detail, wizard,
      resume, companies, settings, tailoring editor) to server-owned queries and
      mutations, removing the per-user localStorage repository once migration
      is complete.
- [ ] Design an explicit, opt-in migration path for existing local workspaces:
      import the per-user `seewe-store:<userId>` data into the signed-in user's
      server rows after verifying ownership, with clear user consent. Never
      auto-associate the legacy shared `seewe-store` data or delete it silently.
- [ ] Attachments/PDF storage with per-user ownership checks (Phase 2.5) and
      server-side ATS PDF generation.
- [ ] Optional dev-only seeding, if needed, must create records only for an
      explicitly chosen account and never a shared fixed demo login.

### 2.5 Storage, media, and PDF

- [ ] `lib/storage`: `StoragePort { put, get, delete, signedUrl }` with an `fs`
      driver (`fs`, `.data/objects/<key>`) and an `r2` driver (S3 SDK +
      presigner), selected by environment.
- [ ] `app/api/files/[...key]/route.ts`: authenticated, enforces
      `users/<userId>/…` ownership, streams in dev or redirects to a signed R2
      URL in prod; sets `Content-Disposition: attachment` and
      `X-Content-Type-Options: nosniff`.
- [ ] `lib/media`: Cloudinary for app assets and user images/video; user avatars
      go to local storage in dev.
- [ ] `lib/pdf/ats-document.tsx`: shared `@react-pdf/renderer` document;
      server-side `renderToBuffer`, stored via the storage port and linked to
      `tailored_resume.pdfKey`. Client-side preview reuses the same component.
- [ ] Attachment and avatar uploads with MIME allowlist and size limits.

### 2.6 Security hardening (built in, not deferred)

- [ ] Security headers (CSP report-only first, then enforced), HSTS,
      `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- [ ] `Cache-Control: no-store` on private pages and API responses.
- [ ] No PII, job descriptions, or session tokens in logs. No stack traces to
      the client in production.

### 2.7 Tests

Testing and QA is deferred to a separate phase by decision. No Vitest, Jest,
Playwright, or other test framework/scripted test suite was added in the auth
foundation phase. Existing `typecheck`, `lint`, and production build checks
remain the available project checks.

- [ ] Future testing phase: gap logic, ATS text and PDF renderers, auth
      integration flows, and repository integration against a test database.

### Production launch prerequisites (not all implemented)

- [ ] Replace local `.env.local` with production configuration: Neon pooled
      `DATABASE_URL`, direct `DATABASE_URL_UNPOOLED` for migrations, a fresh
      `BETTER_AUTH_SECRET`, HTTPS `BETTER_AUTH_URL`, and matching
      `NEXT_PUBLIC_APP_URL`/trusted origin. No code changes are required for
      these switches.
- [ ] Enable email verification and password recovery/reset with a real mail
      provider before accepting real users. Sign-up currently returns an
      enumeration-safe generic success response because verification is off.
- [ ] Configure trusted proxy / client-IP header handling for the hosting
      provider so DB-backed auth rate limits key on the real client address.
- [ ] Implement account deletion and account-management flows (removed/hidden
      for now).
- [ ] Complete Phase 2.4 server-owned data migration and ownership isolation
      before storing real resumes/jobs/companies server-side or claiming
      multi-user data isolation. Current local data is browser-local.
- [ ] Complete security headers/CSP, secret scanning, monitoring/backups, and
      the deferred testing/QA phase.

---

## Phase 3 — Hardening and deploy

- [ ] 3.1 RLS verification tests (user B cannot read user A rows) and a secret
      scan in CI.
- [ ] 3.2 Performance and accessibility audit; enforce the CSP.
- [ ] 3.3 Deploy to Vercel + Neon + R2 + Cloudinary.
- [ ] 3.4 Add social auth, email verification, and password reset once a mail
      provider is chosen (email/password Better Auth is already in place).

---

## Risks

- Tailwind 4 and shadcn 4 use a newer theme variable scheme; confirmed working in
  Phase 0, revisit if components misbehave.
- Next 16 and React 19.3 are bleeding edge. zustand, next-themes, and geist are
  compatible; re-check any new dependency.
- `@react-pdf/renderer` server rendering on Vercel needs a Node runtime; verify
  bundle size and cold starts in Phase 2.
- RLS with a transaction-scoped GUC depends on `postgres.js` transactions
  surviving Neon pooling; `set_config(..., true)` is local to the transaction and
  is the design that makes this safe.
- Hydration mismatches from a persisted store are a recurring trap; the
  `StoreGate` (now scoped by server-verified user id) must remain the single
  entry point for store-backed screens. Each Better Auth user reads/writes only
  `seewe-store:<userId>`; the legacy `seewe-store` key is intentionally not
  loaded.
- Better Auth rate limiting uses the `auth.rate_limit` table; in serverless
  production the client IP must come from a trusted proxy header, otherwise
  clients may share a rate-limit key. Configure proxy trust with the host.
- The current local data workspace is not a server-side security boundary.
  Until Phase 2.4 lands, do not treat browser-local resumes/jobs as protected
  user-owned server resources.

## Open decisions

1. RLS `auth.uid()` mechanism — **resolved**: `app_current_user_id()` plus the
   `app.current_user_id` GUC set per transaction. Implement in Phase 2.2.
2. Skill catalog ownership — global read-only catalog, seeded, readable by
   authenticated users. Confirm during Phase 2.2.
3. PDF renderer — **resolved**: `@react-pdf/renderer`. Implement in Phase 2.5.
4. Standalone tailoring — **kept**; `tailored_resume.jobApplicationId` stays
   nullable and a `/editor/new` route is added in Phase 1.5.
5. Mail provider for verification/reset — deferred to Phase 3.4.

# Sievy — UI Specification (MVP)

Companion to `PLAN.md` and `DATABASE.md`. This document defines the interface: design tokens, route map, screen-by-screen specs, component inventory, and a ready-to-paste prompt for a mockup tool such as v0.

Scope of the mockup: the core five flows. Everything else is specced here but not required from the generator.

---

## 1. Design thesis

Sievy exists because a machine reads your resume before a person does. The app is a calm, careful workspace for tailoring resumes and tracking applications. The landing carries the night, warm-light atmosphere; the app borrows only its quieter materials: a warm paper canvas, ink and ochre, Instrument Serif page titles, and a warm linen mat around the white resume sheet. The auth split panel is the one place inside the app that keeps the full night treatment. Everything else stays light and utilitarian.

The signature element is the **live resume preview**: a single-column, text-based document rendered from the same model as the exported PDF. It appears on the landing page as the product demo and beside the master and tailoring editors, where it sits on a warm linen reading mat. It updates as the user types and opens in a larger proofreading dialog with a fixed header and a single scrolling viewport. Because the export is real, selectable text, the preview doubles as proof that the output stays ATS-readable.

Everything else follows one rule: spend boldness in one place. Warm paper surfaces, hairline borders, and readable type carry the work; no gradients or shadows appear outside the preview stage and floating surfaces.

---

## 2. Audience and surface

Audience: job seekers applying to many roles, mostly knowledge and tech workers, often applying in bursts and worried about being filtered out. They want speed and control, not a design tool.

Primary surface: desktop web app. Mobile is supported for review and status updates, not for heavy editing.

---

## 3. Design tokens

### 3.1 Color (warm paper, single app theme)

The app ships one intentional light theme. The theme toggle was removed; the landing keeps its own fixed dark hero, paper sections, and night close.

| Token        | Hex       | Use                                          |
| ------------ | --------- | -------------------------------------------- |
| `background` | `#F5F0E7` | App canvas (warm paper)                      |
| `card`       | `#FFFDF8` | Cards, panels, inputs                        |
| `foreground` | `#171512` | Primary text and ink buttons                 |
| `muted`      | `#6B645A` | Secondary text, labels                       |
| `border`     | `#E2D9CB` | Hairlines, dividers, input strokes           |
| `brand`      | `#845E25` | Ochre accent: links, active nav, focus rings |
| `brand-soft` | `#F1E6D2` | Active nav tint and soft accent fills        |
| `gold`       | `#DDB878` | Logo tile, lit-page accents, italic display  |
| `night`      | `#0B0A09` | Preview stage, dialog backdrops, auth panel  |
| `correction` | `#B83A41` | Skill gaps, removed items, destructive       |

Semantic interaction tokens: surfaces and states are named (`field`, `subtle`, `hover`, `strong`, `disabled`, `glass`, `scrim`), as are lines (`line`, `line-strong`, `hairline`), ink (`ink-soft`, `night-muted`, `night-subtle`), focus rings (`ring-soft`, `brand-ring`, `destructive-ring`), destructive tints, the muted avatar palette, and status soft fills. App components use these token utilities only; do not use opacity variants of base colors, custom hex/rgb/hsl values, raw `shadow-md`/`shadow-lg`, or `rounded-2xl` in app code. Form controls share `controlSurface` and `controlHeight` from `components/ui/control-styles.ts`.

Status colors (used as pills, dots, and timeline nodes):

| Status         | Hex       |
| -------------- | --------- |
| `saved`        | `#6B645A` |
| `applied`      | `#2C7A57` |
| `heard_back`   | `#95610F` |
| `interviewing` | `#2663A3` |
| `rejected`     | `#B83A41` |
| `offer`        | `#171512` |

Primary actions use ink on warm white. Ochre handles active states, links, accents, and focus. Status colors stay semantic and always ship with a text label.

### 3.2 Type

- Page titles, empty-state titles, auth headings: **Instrument Serif** (regular 400, italic for emphasis).
- UI and body: **Geist Sans**.
- Data and micro-labels: **Geist Mono**, used for eyebrow labels, dates, skill tags, counts, and version numbers.
- Resume document: **Liberation Serif** (metric match for the reference template PDF), used only inside `ResumePaper` and the exported PDF.

All app typography uses named theme tokens (`text-display-hero`, `text-page-title`, `text-page-title-lg`, `text-subtitle`, `text-panel-title`, `text-stat`, plus the base `2xs`–`base` scale). Do not add arbitrary `text-[...]` sizes in app components.

Scale (raised for comfortable reading; no text below `12px`):

| Role                  | Size / line-height | Weight | Notes                               |
| --------------------- | ------------------ | ------ | ----------------------------------- |
| Page title            | 38–44 / 1.05       | 400    | Instrument Serif, mobile steps down |
| Panel / section title | 18 / 1.4           | 600    | Geist Sans                          |
| Stat value            | 34 / 1             | 600    | tabular numerals                    |
| Body / reading        | 16 / 1.6           | 400    | long-form and editing text          |
| UI / table            | 15 / 1.45          | 400    | Tailwind `text-sm`                  |
| Labels / metadata     | 13 / 1.25          | 500    | Tailwind `text-xs`                  |
| Micro / eyebrow       | 12 / 1.05          | 500    | Tailwind `text-2xs`, mono           |

### 3.3 Shape, spacing, controls, motion

- Radius: `10px` for controls, `16px` for surfaces and overlays, full pill for status and skill tags.
- Borders: 1px warm hairline rings or borders. **Each section is its own single-level card** (`rounded-xl`, hairline ring, `--shadow-card`); repeated items use hairline dividers inside the card and never nest cards inside cards.
- Shadows: soft and warm on cards; stronger lift on dialogs, popovers, and floating toolbars.
- Controls: inputs, selects, comboboxes, date pickers, and default buttons are `40px` tall; compact `sm` buttons are `36px` and `xs` buttons are `32px`. Mobile touch targets are at least `40px`.
- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 48, 64.
- Case: sentence case for headings, labels, and buttons. Uppercase mono is reserved for sparse `Eyebrow` labels.
- Content width: **one shared outer rail** (`.app-rail`, max `1680px`, side gutters `clamp(20px, 2.5vw, 40px)`) is used by the topbar and every route. Pages choose an inner measure: prose stays near `72ch`, settings uses a two-column grid, dashboards split into 5/7 columns at `2xl`, and editors give the live preview slightly more than half the rail. There are no route-specific width caps.
- Shared preview surface: `ResumeStage` (`components/app/resume-stage.tsx`) owns the warm linen mat (soft light, hairline ring, subtle grain, deeper paper shadow) and a separate scroll viewport. It is used by the inline editor preview, the expanded proofreading dialog, the job-detail preview, and the wizard preview card. The outer mat may clip its rounded corners; the inner viewport is the only element that scrolls (`overflow-y: auto`), so visual clipping never fights scroll utilities. Scrollable viewports are focusable regions with a visible ochre focus outline. The 240px sidebar and topbar stay on warm light surfaces.
- Motion: 120 to 180ms ease-out for hover and open states; the landing keeps its own load and sheet animations. Respect `prefers-reduced-motion`.

---

## 4. Information architecture

```
/                     Landing
/sign-in  /sign-up    Auth (email + password)
/onboarding           Redirects to the master-resume import flow
/dashboard            Overview: status counts, follow-ups, recent applications
/jobs                 Applications list (dense table)
/jobs/new             New-job wizard (details -> JD -> tailor -> download -> applied)
/jobs/[id]            Job detail (timeline, interviews, contacts, attachments, notes)
/editor/[id]          Tailoring editor for a job (editor + live preview)
/editor/new           Standalone tailoring (no job required)
/resume               Master resume view and edit
/resume/import        Import a PDF resume and review before filling the master
/companies            Saved companies
/companies/new        New company form
/companies/[id]/edit  Edit a company
/settings             Profile, template, appearance, privacy and data
```

App shell: a 240px warm-white sidebar on the left (Dashboard, Jobs, Master resume, Companies, Settings, account block) and a 64px sticky topbar (command search, "New job / resume" as the single global primary action, account menu). The topbar's inner container and every page share `.app-rail` (max 1680px, matching gutters), so their edges always align. The sidebar collapses to a sheet below `lg`. There is no theme toggle; the app ships one warm-light theme and the landing keeps its own fixed sections.

Hydration: the persisted store starts with seed fixtures and rehydrates on the client (`skipHydration: true`), while `StoreGate` holds page content behind a skeleton. Shell widgets that sit outside `StoreGate` must not render seed data before `hydrated` is true. The sidebar Jobs count is hidden until hydration; the command search trigger is disabled and its job/company groups are empty until hydration.

---

## 5. Screen specs

Each spec lists layout, components, and the states the mockup should show.

### 5.1 Landing

Job: make the visitor feel the shift from one static resume to a version shaped for each role, then prove it with the real document. The landing is art-directed and independently themed (night hero, warm paper narrative, night proof and close), so it does not follow the app light/dark switch. Tokens and styles live in `app/(marketing)/landing.css`.

- Headline: "Same experience. Better light." Instrument Serif, with the second line in italic gold.
- Subhead: experience written down once, shaped into a focused copy for every role without changing the facts, and an ATS-readable PDF on every download.
- Primary CTA: "Start free". Secondary: "See how it works" (anchors to the process).
- Nav: `How it works`, `The proof`, `Sign in`, and a compact `Start free` pill over the hero. No sticky nav on the landing.
- Hero visual: a warm light beam across a live `ResumePaper` that visitors can switch between three target companies and roles (Monogram, Halcyon, Fieldnote). Switching changes the tailored headline and summary and updates a caption naming the role and the emphasis that changed, so the demo is the real editor component, not a screenshot.
- "Why tailor": one resume cannot speak to every role. Three ruled facts cover the source resume, each tailored copy, and every download.
- "How it works": three numbered rows (build the master, tailor a copy, download and track). The numbers are a real sequence.
- "The proof": the same tailored resume shown as **Visual** (full `ResumePaper`) and **ATS text** (a scrollable monospace extraction). Three notes confirm selectable text, single-column structure, and parity between preview and PDF.
- "After you send it": status timeline, interviews, contacts, attachments, and follow-ups, demonstrated with a paper ledger of four applications and a next follow-up.
- Closing CTA: "Your next role deserves your best version." over a low warm horizon glow. Minimal dark footer.

States: role tabs (selected/unselected, keyboard arrow/Home/End navigation, `aria-selected` tab panel); the ATS text region is keyboard scrollable. Hero copy, light, and paper have a short load sequence; the sheet re-enters on role change. Reduced motion disables all animation and transitions. No external hero imagery is loaded.

### 5.2 Auth (`/sign-in`, `/sign-up`)

- Split layout at `lg` and above: a night panel on the left carrying the landing headline ("Same experience. Better light.") and the wordmark; on the right, a warm paper canvas with a centred card (max width ~432px). Below `lg`, the wordmark sits above the card.
- Card: eyebrow, Instrument Serif heading ("Welcome back" / "Create your account"), one-line description, fields, ink submit button, and a single link to the other mode.
- Fields: email, password. Sign-up adds confirm password. Password show/hide toggle.
- Inline validation on blur. Error text in correction red under the field.
- Link between sign-in and sign-up.
- Loading state: button shows a spinner and disables.
- Error state: a hairline alert above the form field group, not a toast. Auth errors are generic ("Invalid email or password") and never reveal whether an account exists.
- No social buttons and no demo-credentials banner in the MVP. Social providers return in Phase 3.4.

### 5.3 Onboarding, master resume (`/onboarding`)

Job: build the one master resume. Mandatory before tailoring.

Layout: two columns. Left rail lists sections with a completion check. Right column is the active section form. Footer bar holds "Save and continue".

```
┌───────────────┬───────────────────────────────────────────┐
│ Sections      │  Experience                                │
│ ● Headline    │  ┌───────────────────────────────────────┐ │
│ ● Summary     │  │ Title        Company                  │ │
│ ● Contact     │  │ [__________] [__________________]     │ │
│ ● Experience  │  │ Start        End        Current        │ │
│ ○ Education   │  │ [______]     [______]   [x]            │ │
│ ○ Skills      │  │ Bullets                               │ │
│ ○ Projects    │  │ - [________________________________]   │ │
│ ○ Certs       │  │ - [________________________________]   │ │
│ ○ Languages   │  │ [+ Add bullet]                         │ │
│               │  └───────────────────────────────────────┘ │
│ progress 40%  │  [+ Add experience]                        │
│               │                    [ Save and continue ]    │
└───────────────┴───────────────────────────────────────────┘
```

- Sections: Headline, Summary, Contact, Experience, Education, Skills, Projects, Certifications, Languages.
- Repeated items (experience, education, projects, certs, languages) are cards with add, edit, remove, and drag to reorder.
- Long text (summary, experience bodies, project descriptions) uses the markdown editor: a toolbar, a raw view, and a preview. Experience bodies are freeform — start a line with `- ` for a bullet, or write prose.
- Skills are added in bulk (comma or newline separated) with an optional category (suggested list plus custom). Categories group the section in the PDF, and skills are saved to a reusable library.
- Resume dates use a month/year picker; tracking dates use a day picker. Both are keyboard operable.
- Note near the top: "This is your master resume. Tailoring always edits a copy, never this."
- A first-time user can import a PDF resume: the file is parsed in the browser (no upload), and a review step lets them fix anything before it fills the master.
- Completion gate: the app blocks tailoring until required sections are non-empty.

States: empty section (invitation to add the first item), loading skeleton, validation errors, save success (inline check, not a toast).

### 5.4 Dashboard (`/dashboard`)

Job: see the whole search at a glance.

- Row of status stat cards: Saved, Applied, Heard back, Interviewing, Offer. Each shows a count and its status color as a small dot. Clicking filters the jobs list.
- "Follow-ups due" list: applications with a `nextFollowUpDate` on or near today, each row with company, position, date, and a "Mark done" action.
- "Recent applications" table: last 5 to 8 rows, columns Company, Position, Status, Applied, Actions.
- Primary button top right: "New job / resume".
- Empty state (no applications): centered block explaining the combined flow with a "Add your first job" button, plus a secondary "Tailor a resume without a job".

States: empty, loading (skeleton rows), populated.

### 5.5 Jobs list (`/jobs`)

- Dense data table. Columns: Company, Position, Status (pill), Location, Work mode, Applied date, Next follow-up, Actions.
- Toolbar: search input, status filter (multi-select pills), work mode filter, and a sort menu.
- Row click opens `/jobs/[id]`.
- Row actions menu: Tailor a new version, Edit, Delete.
- Pagination or virtual scroll for long lists.
- Empty state mirrors the dashboard empty state.

### 5.6 New-job wizard (`/jobs/new`)

A stepper across four steps. The resume is tailored inside the flow, so the job ends as `applied` only after download.

```
Details  ──  Job description  ──  Tailor  ──  Download
```

1. **Details.** Company (combobox that suggests and reuses existing companies), position, location, work mode, employment type, source, applied date, salary fields (min, max, currency, period), expected salary, equity, bonus, benefits, next follow-up date, notes.
2. **Job description.** Large textarea to paste the JD. Below it, a skills editor: add required skills manually (combobox against the skill catalog), mark required optional. Note: "Skills are entered manually. No AI is used in this version."
3. **Tailor.** Embedded tailoring editor (see 5.8) scoped to this job, with the JD and gap panel on the right. A "Save as draft" action creates or updates the job as `saved`.
4. **Download.** Shows the generated resume preview with the VISUAL / ATS TEXT toggle, a filename field, and a "Download and mark applied" button. Saving a draft and downloading are separate actions: only downloading moves the job to `applied` and adds the first timeline entry.

States: per-step validation, disabled next until valid, generating spinner on the download step, success transition into the job detail.

### 5.7 Job detail (`/jobs/[id]`)

- Header: company and position, status pill, applied date, and a primary "Tailor a new version" button.
- Left column: role details (location, work mode, employment type, salary, source, follow-up, expected salary, equity, bonus), the pasted JD in a 48rem-max scroll box, notes capped near reading measure.
- Right column (400px at `2xl`, 360px at `lg`): the current tailored resume in a compact `ResumeStage` linen mat (version badge, download, open editor), then the status timeline. The aside scrolls with the page rather than sticking, since its content can exceed the viewport.
- Below header: the **status timeline**, oldest to newest, each node showing status, timestamp, and note. A control to change status opens a small dialog that requires a note and appends to history.
- Tabs or stacked sections: Overview, Interviews (round, type, scheduled time, outcome, notes), Contacts (name, role, email, phone, notes), Attachments.

States: no tailored resume yet (shows a prompt to tailor), no interviews, no contacts, status change success.

### 5.8 Tailoring editor (`/editor/[id]`, `/editor/new`)

The core screen. Three panes and a top bar. `/editor/new` is the same editor with no job attached (standalone tailoring); the job-description and gap panes show an empty prompt and the version badge is hidden until the first save.

```
┌───────────────────────────────────────────────────────────────────────┐
│ ← Back   Acme — Backend Engineer   v2   [ Visual ][ ATS TEXT ]  [Download]│
├──────────────┬────────────────────────────────────┬───────────────────┤
│ Master       │  Tailored copy                     │  Job description  │
│ sections     │                                    │  ┌─────────────┐  │
│              │  Headline                          │  │ ...pasted    │  │
│ ☰ Experience │  [ Backend Engineer            ]   │  │ JD text...   │  │
│ ☰ Education  │                                    │  └─────────────┘  │
│ ☰ Skills     │  Experience                        │                   │
│ ☰ Projects   │  ┌──────────────────────────────┐  │  Skill gaps       │
│ ☰ Certs      │  │ Backend Engineer · Acme      │  │  Missing here     │
│ ☰ Languages  │  │ - Built a payments ... [x]   │  │  ● Kubernetes     │
│              │  │ - [ + add bullet ]           │  │  ● Terraform      │
│ Visibility   │  └──────────────────────────────┘  │  Missing from JD  │
│ ○ summary    │  [+ Add from master]               │  ● GraphQL        │
│ ○ contact    │                                    │  [Insert skills]  │
│              │  reorder · remove · restore        │                   │
└──────────────┴────────────────────────────────────┴───────────────────┘
```

- **Left pane: master sections.** Toggle visibility per section (summary, contact, each section). Drag to reorder sections. The source never changes; this only affects the copy.
- **Center pane: tailored copy.** Directly editable. Removed heading markers exist on every editable block: dropdown to restore or remove, and remove. Removed items show in correction red until committed. On wide screens the pane splits into the editor beside a sticky **live preview** built from `ResumePaper` on a warm linen `ResumeStage` mat. On desktop the inline preview is bounded and scrolls inside its own viewport; below `lg` it has no height cap and flows with the page. Every edit is reflected instantly without rendering a PDF. The preview header has an **Expand** button that opens a large, read-only proofreading dialog on a warm paper surface: fixed header, a 48rem-max sheet, one scrollable body (keyboard and touch reachable, `overscroll-behavior: contain`), and Escape or the close button to dismiss. On narrow screens the preview stacks beneath the editor.
- **Layout:** the toolbar floats at `top-20` inside the rail (no full-bleed negative margins); at `lg` the grid gives the preview slightly more than half the width. On mobile, a segmented control switches between Sections, Resume, and Job, and a floating sticky bar holds Save and Download.
- **Long text** (summary, experience bodies, project descriptions) uses a lightweight markdown editor: a formatting toolbar, a raw view, and a preview rendered from the same parser as the PDF. Supported formatting is bold, italic, underline, links, and bullet/ordered lists; all of it survives into the PDF as selectable text.
- **Right pane: job description and gaps.** JD scroll box on top. Gap panel below: "Missing from your resume" (JD skills with no master match) and "Not in this job" (master skills absent from the JD). Each gap skill row has an insert action that adds it to the tailored copy.
- **Top bar.** Back link, job context, version badge (v1, v2, ...), save status, and a Download button.
- Re-tailoring for the same job bumps the version and preserves prior PDFs.

States: unsaved changes indicator, saving, save success, generating PDF, generate error, no JD attached (right pane shows an empty prompt).

### 5.9 Master resume (`/resume`)

Read-first view of the master, sectioned like a document, with an "Edit" action that reopens the onboarding editor layout. A banner: "This is your master. Tailored resumes edit a copy." May include an optional export PDF preview tab; live editing uses Visual preview.

### 5.10 Settings (`/settings`)

- Two-column card grid at `xl` inside the standard rail: Profile and Resume template. Cards use the standard Section primitive.
- Profile: avatar, name, read-only email (with a short read-only hint), Save profile. There is no Privacy and data card, Delete account action, or demo-data tooling until those backend features exist.
- Resume template: the single ATS single-column template in a tinted row with a selected marker. No redundant section description or "More templates soon" line.
- Connected accounts (social sign-in) return in Phase 3.4; the section is hidden in the MVP.

### 5.11 Companies (`/companies`)

- Table: name, website, careers URL, industry, size, applications count.
- Create and edit dialog. Companies are reused when a new job is added.

---

## 6. Component inventory

Base: Button (primary, secondary, ghost, destructive), Input, Textarea, Label, Select, Combobox (async: skills, companies), Checkbox, Radio group, Switch, Dialog, Sheet, Dropdown menu, Tabs, Segmented control, Tooltip, Toast, Table, Pagination, Skeleton, Avatar, Badge.

Shared app primitives: `Surface` (single-level card), `StatCard`, `CompanyAvatar`, `LogoMark`, `CurrencyInput`/`CurrencySelect`, `Section` (top rule + enable switch + collapse), `Field`/`FieldGrid` (auto label association), `RepeatableList`/`RepeatableItem`, `ToggleRow`, `DataList`/`DataListRow`, `FormDialog`, `PreviewAside`, `Eyebrow`, `Wordmark`, `SkillsField`, `MarkdownEditor`, `MonthYearPicker`, `DatePicker`, `PageHeading`, `EmptyState`, `StatusPill`, `StatusTimeline`, `GapPanel`, `VersionBadge`.

---

## 7. Responsive

- Sidebar: full labels on desktop, icon rail on tablet, sheet on mobile.
- Dashboard and jobs list: tables collapse into stacked cards under ~640px.
- Editor: single pane at a time on mobile with a top segmented control (Master / Tailored / JD). The top bar keeps the preview toggle and Download.
- Wizard: steps stack vertically; the stepper becomes a progress bar.
- Minimum supported width: 360px.

---

## 8. Accessibility

- Visible focus ring on every interactive element, using the focus token.
- Combobox and menus are fully keyboard operable with arrow keys, Enter, and Escape.
- Status is never conveyed by color alone: each pill carries its label, and timeline nodes carry text.
- Timeline is marked up as an ordered list. Status changes are announced through an `aria-live` region.
- Contrast meets WCAG AA in both themes.
- `prefers-reduced-motion` disables the hero toggle animation and any transitions.

---

## 9. Copy rules

Write from the user's side of the screen. Name actions by what they do: "Save and continue", "Download and mark applied". An action keeps its name through the flow, so the button that says "Download" produces a state that says "Downloaded".

Keep it plain and specific. Empty states invite action. Errors say what happened and how to fix it, without apologizing. Sentence case for headings and buttons. No exclamation marks.

---

## 10. Open decisions (from the readiness check)

These are not UI blockers, but they must be settled during M0.

1. RLS auth: `auth.uid()` must be provided as a custom SQL function backed by a per-request GUC (`app.current_user_id`) set inside a transaction, since Neon and Docker Postgres do not ship it.
2. Skill ownership: decide whether `skill` is a global read-only catalog or per-user rows. This changes RLS and the autocomplete data source.
3. PDF renderer: choose a text-based library (`pdf-lib`, `@react-pdf/renderer`, or a Puppeteer template). It shapes the ATS template and preview.
4. Tailored snapshot shape: define the `data` JSONB type, mirroring the master sections.
5. Route map is now defined above.

---

## 11. v0 prompt

Paste the block below into v0. It targets plain React with Tailwind, static mock data, and no backend.

```text
Build a set of static UI screens for a web app called Sievy, a resume tailor and job-application tracker. Use plain React function components with Tailwind classes. No Next.js, no routing libraries, no backend, no state management beyond local useState. Use inline mock data. Render each screen as a top-level component. Include a simple screen switcher so I can flip between them.

BRAND AND FEEL
Crisp, dense, and precise, in the spirit of Vercel. High contrast, hairline borders, tight typography, minimal shadows. Light theme is primary; also define dark theme tokens. No gradients except inside data visual cues. No decorative icons beyond simple line icons.

DESIGN TOKENS
Colors (light):
- canvas #FAFAFA
- surface #FFFFFF
- ink #0A0A0A
- muted #666666
- hairline #EAEAEA
- focus #0070F3
Status:
- saved #8F8F8F, applied #30A46C, heard_back #F5A623, interviewing #0070F3, rejected #E5484D, offer #0A0A0A
Correction/red for gaps and removals: #E5484D
Colors (dark): canvas #0A0A0A, surface #111111, ink #FAFAFA, muted #888888, hairline #1F1F1F, focus #3B82F6
Type: Geist Sans for UI and headings, Geist Mono for the ATS parse panel (supports compact mode), skill tags, and dates. Headings tracking -0.02em. Body 14px/22px.
Shape: 6px radius for surfaces and controls; full pill for status and skill tags. 1px borders. Spacing on a 4/8/12/16/24/32/48/64 scale.
Motion: 120-160ms ease-out on hover and open states only.

SCREENS TO BUILD

1. Landing page
- Top nav: wordmark "sievy" on the left; Product, How it works, Sign in on the right.
- Hero headline: "Tailor your resume before the machine reads it."
- Subhead: "Paste a job description, edit a copy of your master resume to match it, and download a PDF any ATS can read. Your master never changes."
- Buttons: primary "Start free", secondary "See a demo".
- Hero visual: an "ATS parse panel" card with a segmented toggle "Visual / ATS text". In ATS text mode show a monospace block of a sample resume as plain text (name, contact, EXPERIENCE, bullet lines). This panel is the signature element.
- Section "How it works": three numbered steps. 1 Build your master. 2 Tailor per job. 3 Track applications.
- Small support band: "Per-user isolation, private file storage, signed download links."
- Minimal footer.

2. Sign in and Sign up
- Centered card, max width about 360px.
- Sign in: Email, Password, primary button "Sign in".
- Sign up: Email, Password, Confirm password, primary button "Create account".
- Inline field validation on blur, error text in #E5484D under the field.
- Link between the two screens.
- No social buttons and no demo credentials in the MVP.

3. Onboarding, master resume builder
- Two-column layout. Left rail lists sections with a check or dot per section and a progress percent: Headline, Summary, Contact, Experience, Education, Skills, Projects, Certifications, Languages.
- Right column shows the Experience section form: Title, Company, Start, End, a Current checkbox, and an editable bullet list with "+ Add bullet". Below, "+ Add experience".
- A top note: "This is your master resume. Tailoring always edits a copy, never this."
- Bottom "Save and continue" button.
- Show the left rail state with Experience active and earlier sections complete.

4. Dashboard and jobs list
- App shell: left sidebar (Dashboard, Jobs, Master resume, Companies, Settings), top bar with search, a primary "New job / resume" button, and an account avatar.
- Status stat cards row: Saved, Applied, Heard back, Interviewing, Offer, each with a count and a small colored dot.
- "Follow-ups due" list: three rows with company, position, date, and a "Mark done" link.
- "Recent applications" dense table: Company, Position, Status pill, Applied, Actions. Status pills use the status colors above and carry text labels.
- Empty state variant for the table: centered message and an "Add your first job" button.

5. Tailoring editor
- Three-pane layout under a top bar.
- Top bar: back link, context "Acme — Backend Engineer", a version badge "v2", a segmented control "Visual / ATS text", a save status "All changes saved", and a primary "Download" button.
- Left pane "Master sections": list Experience, Education, Skills, Projects, Certifications, Languages, each with a drag handle and a visibility toggle. A "Visibility" group with toggles for Summary and Contact.
- Center pane "Tailored copy": an editable document. Show a Headline field, then an Experience card with company, title, and editable bullet lines. Each editable block has a small menu to remove or restore. Make one removed item appear in #E5484D with a "Restore" action. "+ Add from master" at the bottom of the section.
- Right pane: a "Job description" scroll box with pasted text, and below it a "Skill gaps" panel with two groups: "Missing from your resume" (Kubernetes, Terraform) and "Not in this job" (GraphQL). Each gap row has a small "Add" action. Use #E5484D for the missing group.
- Also render an "ATS text" mode of the center pane as a read-only monospace block.

SUB-COMPONENTS
Build reusable: Button (primary, secondary, ghost), Input, Textarea, Combobox, Checkbox, Switch, Dialog, Dropdown menu, Tabs, Segmented control, Tooltip, Toast, Table, Badge, StatusPill, StatusTimeline, StatCard, SkillTag, BulletListEditor, AtsParsePanel, Stepper, VersionBadge.

RESPONSIVE
Sidebar collapses to icons under 1024px and to a sheet under 768px. Tables become stacked cards under 640px. The editor shows one pane at a time on mobile with a segmented control. Minimum width 360px.

ACCESSIBILITY
Visible focus rings using the focus color. Status never conveyed by color alone, always with a text label. Keyboard operable menus and comboboxes. Respect prefers-reduced-motion.

COPY
Use the exact strings given above. Sentence case for headings and buttons. Keep copy plain and specific.
```

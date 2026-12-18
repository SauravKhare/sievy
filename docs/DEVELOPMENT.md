# Sievy development

## Local setup

Requirements:

- Node.js and pnpm 11.
- A PostgreSQL database. The application does not use Docker or provider SDKs.

1. Install dependencies:

```bash
pnpm install
```

2. Copy `.env.example` to `.env.local` and set:

```env
DATABASE_URL=postgresql://sievy_app:<password>@localhost:5432/sievy
MIGRATION_DATABASE_URL=postgresql://sievy_owner:<password>@localhost:5432/sievy
BETTER_AUTH_SECRET=<at-least-32-random-characters>
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`MIGRATION_DATABASE_URL` is optional locally when `DATABASE_URL` already has
schema privileges. Production should use a separate owner role for migrations
and a `sievy_app` role without `BYPASSRLS` at runtime.

3. For a fresh deployed database, run `scripts/bootstrap-db.sql` as a database
   administrator to create or update the owner and runtime roles and grants. Keep
   passwords out of shell history. Run it again after migrations when new tables
   are added.

4. Apply migrations:

```bash
pnpm db:migrate
```

Use `drizzle-kit generate` for schema changes and commit the generated SQL.
Do not use `drizzle-kit push`. RLS policies are in a separate migration.

5. Start the app:

```bash
pnpm dev
```

New accounts start with an empty workspace and are sent to resume import.

## Checks

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Integration tests in `tests/persistence.integration.test.ts` use
`DATABASE_URL` and a live PostgreSQL database. They create uniquely named test
users and remove them after the suite. RLS is active during tests, so the
runtime role must not bypass it.

## How data moves

Server Components call the domain modules in `lib/server` and pass initial data
to client screens. Client mutations use route handlers through TanStack Query
hooks in `lib/client/hooks.ts`. Successful mutations update or invalidate only
the affected query keys.

Server modules:

- `master-resume.ts`: load and transactionally save the full master draft.
- `applications.ts`: applications, status history, skills, interviews,
  contacts, deletion, and dashboard queries.
- `tailored-resumes.ts`: series identity, immutable versions, standalone list,
  and job versions.
- `companies.ts`: company CRUD and reuse during application creation.

Database access goes through `withUser` in `lib/db/index.ts`. It opens a
transaction and sets `app.current_user_id` locally before running queries. RLS
policies then scope every row. Never pass a browser-supplied user id to these
modules.

## Editor behaviour

Master resume:

- The active draft lives in component state.
- Autosave debounces typing, runs one request at a time, and coalesces newer
  edits.
- Every save carries the base version and a mutation id.
- A failed pending draft is stored in IndexedDB before the request and removed
  only after the matching revision is acknowledged.
- A 409 conflict stops automatic retries. The user chooses Load latest or Use my
  copy. The local draft is preserved until a choice is made.

Tailored resume:

- Edits are local until Save or Download.
- Save creates a new immutable version and waits for the server response.
- Download saves first and renders only from the acknowledged snapshot.
- Loading an older version and saving creates a new version after the current
  latest version.

Jobs:

- The wizard does not persist while moving between steps. Save draft creates or
  updates the company, application, skills, and tailored version.
- Status changes update the visible job optimistically and roll back if the
  server rejects the mutation.

## PDFs and files

`@react-pdf/renderer` renders the existing ATS document in the browser. The
document uses bundled Liberation Serif fonts from `public/fonts`. Nothing is
uploaded or stored. Job attachments are not part of the product.

## Authentication and launch work

Better Auth uses PostgreSQL-backed sessions and rate limits in the `auth`
schema. Sign-up does not auto-sign-in. Email verification and password
recovery need a mail provider before public launch. Account deletion, social
sign-in, and account management changes are also outside the current
persistence implementation.

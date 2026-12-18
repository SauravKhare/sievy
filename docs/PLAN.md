# Sievy plan and current architecture

Sievy is a personal resume tailoring and job application tracker. The master
resume is the source of truth. A tailored resume is an independent snapshot.
Job discovery and AI generation are out of scope.

## Implemented

- Better Auth email and password authentication with server-verified sessions.
- PostgreSQL persistence through Drizzle for master resumes, companies,
  applications, status history, interviews, contacts, job skills, and tailored
  resume series and versions.
- RLS on every application table with a transaction-local user id. Application
  modules also scope every query to the authenticated user.
- Server Components load initial page data directly through the same domain
  modules used by route handlers.
- TanStack Query owns client server-state caching, refetching, and targeted
  invalidation. Local React state owns active editor drafts and UI state.
- Master resume autosave uses debounced ordered writes, optimistic concurrency,
  mutation-id replay protection, retry feedback, conflict resolution, and an
  IndexedDB recovery record for an unacknowledged draft.
- Tailored resume saves are explicit, acknowledged, and immutable. Standalone
  resumes have a series identity and can be reopened from `/resumes`. A job has
  one series with multiple versions.
- Job status changes update optimistically and roll back on failure. The server
  updates the application and appends history in one transaction.
- New-job wizard details persist only on Save draft or download. Leaving with
  unsaved input prompts first.
- Generated PDFs render in the browser with React PDF from saved versions. No
  PDF binaries or job attachments are stored.
- Deleting a job removes its status history, interviews, contacts, skills, and
  job-owned tailored series after confirmation.

## Data and security

See `docs/DATABASE.md` for tables, RLS, roles, and migrations.

- All references to `auth.user.id` are `text`.
- Runtime database access uses a role without `BYPASSRLS`; migrations use a
  separate owner connection.
- User ids come only from the server session. The browser never supplies an
  ownership id.
- A stale write returns a conflict. The client keeps the draft and offers load
  latest or explicit replacement.
- Retryable writes carry a stable mutation id so a lost response does not create
  a duplicate.

## Routes and modules

Domain modules live in `lib/server`:

- `master-resume.ts`
- `applications.ts`
- `tailored-resumes.ts`
- `companies.ts`

They own Zod validation, ownership, transactions, conflicts, and idempotency.
Drizzle is private to the server. Route handlers in `app/api` are the client
transport. Server Components call the modules directly.

Client query and mutation hooks live in `lib/client/hooks.ts`.

## Out of scope for this persistence rewrite

Email delivery, email verification, password reset, account deletion, social
sign-in, attachments, object storage, LLM features, and job discovery are not
part of the current implementation. Email verification and password recovery
remain launch prerequisites before accepting public users.

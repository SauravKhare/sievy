# Sievy data model

PostgreSQL is the source of truth. The browser holds only:

- TanStack Query cache for server data.
- In-memory editor state for the active master or tailored resume.
- A small IndexedDB record used to recover an unacknowledged master autosave.

Generated PDFs are rendered in the browser from saved snapshots. Job attachments
were removed. There is no object storage or provider-specific database code.

## Auth and ownership

Better Auth owns the `auth` schema. Its `auth.user.id` is `text`. Every
application ownership column is also `text` and references `auth.user.id`.
Application tables live in `public`.

Every owned table has `user_id`, RLS enabled, forced RLS, and a policy:

```sql
user_id = app_current_user_id()
```

`app_current_user_id()` reads the `app.current_user_id` transaction-local
setting. Application modules call `withUser(userId, work)`, which starts a
transaction and runs:

```sql
select set_config('app.current_user_id', $1, true);
```

The setting cannot leak between transactions or pooled connections. With no
setting, the function returns null and no owned rows are visible.

The runtime role `sievy_app` is a login role without `BYPASSRLS`, superuser, or
ownership of application tables. `sievy_owner` runs migrations. Role setup is
an operator step: see `scripts/bootstrap-db.sql`. The script is idempotent for
passwords and grants and should be rerun after migrations when new tables are
added.

Local development may use one role with `FORCE ROW LEVEL SECURITY` enabled as
long as the role is not a superuser and does not have `BYPASSRLS`. Production
should use the two roles.

## Tables

### Master resume

- `resume`: one row per user, unique `user_id`; headline, summary, contact
  JSONB, template, header visibility, section visibility, integer `version`,
  and last mutation id.
- `resume_experience`
- `resume_education`
- `resume_project`
- `resume_certification`
- `resume_language`
- `resume_skill`: skill name, normalized name, category, level, sort order.
  Skills are user-owned. The picker's suggestion list is static code, not a
  shared table.

Master saves replace the full draft in one transaction. The version check
rejects stale writes. A replayed mutation id returns the saved result.

### Companies and applications

- `company`: normalized name unique per user.
- `job_application`: company, role, description, compensation, status,
  follow-up date, notes, version, and last mutation id.
- `application_status_history`: append-only status changes with note and
  timestamp.
- `job_skill`: required and optional skills for an application.
- `interview`
- `contact`

Creating an application inserts its company reuse, application, initial status
history, and skills in one transaction. Status changes append history in the
same transaction. Deleting an application cascades to history, interviews,
contacts, skills, and job-owned tailored resume series. Company deletion is
restricted while applications reference it.

### Tailored resumes

- `tailored_resume`: the series identity. It has an owner, source master, name,
  optional job application, current version number, and last mutation id. A
  job can own at most one series. Standalone series have no job application.
- `tailored_resume_version`: immutable JSONB snapshot, version number, file
  name, and timestamp. Unique on series and version.

Saving always creates a new version. The series row is locked, the expected
version is checked, the snapshot is inserted, and the current version advances
in one transaction. A client mutation id makes retries return the existing
saved version. Versions have no foreign keys to master child rows, so changing
the master never changes an existing snapshot.

The current version is the latest saved version. Loading an older version and
saving creates a new version after the current one.

## Migrations

Drizzle Kit generates and applies versioned SQL migrations. Do not use `push`.

- `drizzle/0000_auth_foundation.sql`: Better Auth tables in `auth`.
- `drizzle/0001_purple_black_bolt.sql`: application tables, constraints, and
  indexes in `public`.
- `drizzle/0002_rls_policies.sql`: helper function, forced RLS, and policies.

Commands:

```bash
pnpm db:generate
pnpm db:migrate
```

`drizzle.config.ts` uses `MIGRATION_DATABASE_URL`, then the legacy
`DATABASE_URL_UNPOOLED`, then `DATABASE_URL`. The web application only uses
`DATABASE_URL`.

## Verification

`tests/persistence.integration.test.ts` runs against PostgreSQL with the
runtime role and covers RLS isolation, autosave conflicts and replay, job
creation and status history, tailored snapshot independence, cascade deletion,
and standalone series. Run:

```bash
pnpm test
```

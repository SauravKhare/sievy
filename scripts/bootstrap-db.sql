-- Run once as a database administrator before the first migration.
-- Example:
--   psql "$ADMIN_DATABASE_URL" \
--     -v owner_password='replace-me' \
--     -v app_password='replace-me' \
--     -f scripts/bootstrap-db.sql
--
-- The owner runs migrations. The app role is used by the web application and
-- never owns application tables. Keep both passwords out of shell history.

\set ON_ERROR_STOP on
\if :{?owner_password}
\else
\echo 'Pass -v owner_password=... and -v app_password=...'
\quit
\endif
\if :{?app_password}
\else
\echo 'Pass -v owner_password=... and -v app_password=...'
\quit
\endif

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sievy_owner') THEN
    CREATE ROLE sievy_owner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sievy_app') THEN
    CREATE ROLE sievy_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

ALTER ROLE sievy_owner WITH LOGIN PASSWORD :'owner_password'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
ALTER ROLE sievy_app WITH LOGIN PASSWORD :'app_password'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;

DO $$
BEGIN
  EXECUTE format(
    'GRANT CONNECT, CREATE ON DATABASE %I TO sievy_owner',
    current_database()
  );
  EXECUTE format(
    'GRANT CONNECT ON DATABASE %I TO sievy_app',
    current_database()
  );
END
$$;

ALTER SCHEMA public OWNER TO sievy_owner;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO sievy_app;

-- Re-run this script after migrations to refresh grants for new tables.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sievy_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO sievy_app;

ALTER DEFAULT PRIVILEGES FOR ROLE sievy_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sievy_app;
ALTER DEFAULT PRIVILEGES FOR ROLE sievy_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO sievy_app;

DO $$
BEGIN
  IF to_regprocedure('public.app_current_user_id()') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION public.app_current_user_id() TO sievy_app;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    GRANT USAGE ON SCHEMA auth TO sievy_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA auth TO sievy_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA auth TO sievy_app;
    ALTER DEFAULT PRIVILEGES FOR ROLE sievy_owner IN SCHEMA auth
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sievy_app;
    ALTER DEFAULT PRIVILEGES FOR ROLE sievy_owner IN SCHEMA auth
      GRANT USAGE, SELECT ON SEQUENCES TO sievy_app;
  END IF;
END
$$;

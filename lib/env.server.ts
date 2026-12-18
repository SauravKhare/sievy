/**
 * Server-only environment validation. Import this only from server modules
 * (auth configuration, database client, server components, route handlers).
 * Never expose these values through a NEXT_PUBLIC_ variable or a client bundle.
 */

export interface ServerEnv {
  DATABASE_URL: string
  MIGRATION_DATABASE_URL?: string
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL: string
  NEXT_PUBLIC_APP_URL: string
}

let cachedEnv: ServerEnv | null = null

function readRequired(name: string): string {
  const value = process.env[name]?.trim()
  if (!value)
    throw new Error(`Missing required server environment variable: ${name}`)
  return value
}

function readUrl(name: string, value: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`Invalid URL in server environment variable: ${name}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(
      `Server environment variable ${name} must use http or https`,
    )
  }
  return url.origin
}

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv

  const databaseUrl = readRequired('DATABASE_URL')
  if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection string')
  }

  const secret = readRequired('BETTER_AUTH_SECRET')
  if (secret.length < 32) {
    throw new Error('BETTER_AUTH_SECRET must be at least 32 characters')
  }

  const migrationDatabaseUrl =
    process.env.MIGRATION_DATABASE_URL?.trim() || undefined
  if (
    migrationDatabaseUrl &&
    !/^postgres(ql)?:\/\//.test(migrationDatabaseUrl)
  ) {
    throw new Error(
      'MIGRATION_DATABASE_URL must be a PostgreSQL connection string',
    )
  }

  cachedEnv = {
    DATABASE_URL: databaseUrl,
    MIGRATION_DATABASE_URL: migrationDatabaseUrl,
    BETTER_AUTH_SECRET: secret,
    BETTER_AUTH_URL: readUrl(
      'BETTER_AUTH_URL',
      readRequired('BETTER_AUTH_URL'),
    ),
    NEXT_PUBLIC_APP_URL: readUrl(
      'NEXT_PUBLIC_APP_URL',
      readRequired('NEXT_PUBLIC_APP_URL'),
    ),
  }
  return cachedEnv
}

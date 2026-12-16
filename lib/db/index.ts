import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import { getServerEnv } from '@/lib/env.server'

import * as schema from './schema'

/**
 * Server-only PostgreSQL client. `prepare: false` keeps the same driver
 * configuration compatible with a local PostgreSQL server and Neon's pooled
 * connection endpoint. Cached on globalThis so development hot reloads do not
 * open a new pool on every edit.
 */
function createDatabase() {
  const client = postgres(getServerEnv().DATABASE_URL, {
    prepare: false,
    max: process.env.NODE_ENV === 'production' ? 5 : 10,
  })
  return drizzle(client, { schema })
}

type Database = ReturnType<typeof createDatabase>

const globalForDb = globalThis as unknown as {
  __ceeweDb?: Database
}

export const db: Database = globalForDb.__ceeweDb ?? createDatabase()

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__ceeweDb = db
}

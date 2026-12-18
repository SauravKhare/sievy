import { sql } from 'drizzle-orm'
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import { getServerEnv } from '@/lib/env.server'

import * as schema from './schema'

/**
 * Server-only PostgreSQL client. `prepare: false` keeps the driver compatible
 * with pooled PostgreSQL endpoints. The runtime URL must use a role without
 * BYPASSRLS; RLS policies restrict every application query to the user set by
 * `withUser`.
 */
function createDatabase() {
  const client = postgres(getServerEnv().DATABASE_URL, {
    prepare: false,
    max: process.env.NODE_ENV === 'production' ? 5 : 10,
  })
  return drizzle(client, { schema })
}

export type AppDb = PostgresJsDatabase<typeof schema>
export type AppTx = Parameters<Parameters<AppDb['transaction']>[0]>[0]

const globalForDb = globalThis as unknown as {
  __sievyDb?: AppDb
}

export const db: AppDb = globalForDb.__sievyDb ?? createDatabase()

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__sievyDb = db
}

/**
 * Runs application queries in a transaction with a transaction-local user id.
 * The setting cannot leak to another pooled connection or another transaction.
 */
export async function withUser<T>(
  userId: string,
  work: (tx: AppTx) => Promise<T>,
): Promise<T> {
  if (!userId) throw new Error('withUser requires an authenticated user id')
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('app.current_user_id', ${userId}, true)`,
    )
    return work(tx)
  })
}

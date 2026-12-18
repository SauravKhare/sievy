import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

// Local development loads .env.local; production/CI supplies env directly.
config({ path: '.env.local', quiet: true })

const databaseUrl =
  process.env.MIGRATION_DATABASE_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error(
    'MIGRATION_DATABASE_URL, DATABASE_URL_UNPOOLED, or DATABASE_URL is required to generate or apply Drizzle migrations',
  )
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './lib/db/schema/index.ts',
  out: './drizzle',
  dbCredentials: {
    url: databaseUrl,
  },
})

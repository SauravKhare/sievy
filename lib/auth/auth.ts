import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { nextCookies } from 'better-auth/next-js'

import { db } from '@/lib/db'
import * as schema from '@/lib/db/schema'
import { getServerEnv } from '@/lib/env.server'

const env = getServerEnv()

export const auth = betterAuth({
  appName: 'Ceewe',
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.NEXT_PUBLIC_APP_URL],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
    schemaName: 'auth',
  }),
  emailAndPassword: {
    enabled: true,
    // Do not sign in automatically on registration. This keeps sign-up
    // responses identical for new and existing emails (no account
    // enumeration) while email verification remains disabled locally.
    autoSignIn: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: true,
    storage: 'database',
    modelName: 'rateLimit',
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 5 },
    },
  },
  plugins: [nextCookies()],
})

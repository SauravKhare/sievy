// Better Auth lives in the dedicated `auth` schema. Application tables live in
// `public` and are protected by RLS.
export * from './auth'
export * from './app'

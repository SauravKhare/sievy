'use client'

import { createContext, useContext } from 'react'

export interface SessionUser {
  id: string
  name: string
  email: string
  image?: string | null
}

const SessionContext = createContext<SessionUser | null>(null)

/**
 * Passes the server-verified Better Auth user down to client components. This
 * is display state only; it is never used as an authorization boundary.
 */
export function SessionProvider({
  user,
  children,
}: {
  user: SessionUser
  children: React.ReactNode
}) {
  return (
    <SessionContext.Provider value={user}>{children}</SessionContext.Provider>
  )
}

export function useSessionUser(): SessionUser {
  const user = useContext(SessionContext)
  if (!user) {
    throw new Error('useSessionUser must be used inside SessionProvider')
  }
  return user
}

export function userInitials(user: Pick<SessionUser, 'name' | 'email'>) {
  const source = user.name.trim() || user.email
  const words = source.split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

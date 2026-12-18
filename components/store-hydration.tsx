'use client'

import { useEffect } from 'react'

import { hydrateStoreForUser } from '@/lib/data/store'

/**
 * Loads the local workspace that belongs to the server-verified Better Auth
 * user. New users start with an empty workspace.
 */
export function StoreHydration({ userId }: { userId: string }) {
  useEffect(() => {
    void hydrateStoreForUser(userId)
  }, [userId])

  return null
}

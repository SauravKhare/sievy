'use client'

import type { MasterResumeData } from '@/lib/types'

export interface MasterDraftRecord {
  key: string
  userId: string
  resumeId: string
  baseVersion: number
  data: MasterResumeData
  updatedAt: number
}

const DB_NAME = 'sievy-drafts'
const STORE = 'master-drafts'

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'key' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => resolve(null)
  })
}

function keyFor(userId: string, resumeId: string): string {
  return `${userId}:${resumeId}`
}

export async function getMasterDraft(
  userId: string,
  resumeId: string,
): Promise<MasterDraftRecord | null> {
  const db = await openDb()
  if (!db) return null
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly')
    const request = tx.objectStore(STORE).get(keyFor(userId, resumeId))
    request.onsuccess = () =>
      resolve((request.result as MasterDraftRecord | undefined) ?? null)
    request.onerror = () => resolve(null)
  })
}

export async function putMasterDraft(record: MasterDraftRecord): Promise<void> {
  const db = await openDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
  })
}

export async function deleteMasterDraft(
  userId: string,
  resumeId: string,
): Promise<void> {
  const db = await openDb()
  if (!db) return
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(keyFor(userId, resumeId))
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
  })
}

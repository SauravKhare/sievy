'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import {
  deleteMasterDraft,
  getMasterDraft,
  putMasterDraft,
} from '@/lib/client/draft-db'
import { ApiError, apiFetch } from '@/lib/client/api'
import type {
  MasterResumeData,
  MasterResumeSnapshot,
  SaveMasterResult,
} from '@/lib/types'

export type MasterSaveStatus =
  'saved' | 'dirty' | 'saving' | 'error' | 'conflict'

function requestId(): string {
  return crypto.randomUUID()
}

export function useMasterAutosave(
  userId: string,
  initial: MasterResumeSnapshot,
) {
  const [data, setData] = useState<MasterResumeData>(initial.data)
  const [status, setStatus] = useState<MasterSaveStatus>('saved')
  const [serverSnapshot, setServerSnapshot] =
    useState<MasterResumeSnapshot | null>(null)

  const dataRef = useRef(data)
  const versionRef = useRef(initial.version)
  const revisionRef = useRef(0)
  const savedRevisionRef = useRef(0)
  const inFlightRef = useRef(false)
  const conflictRef = useRef(false)
  const statusRef = useRef<MasterSaveStatus>('saved')
  const retryCountRef = useRef(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const maxWaitRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const flushRef = useRef<() => Promise<void>>(async () => {})
  const scheduleRef = useRef<(delay?: number) => void>(() => {})

  const setSaveStatus = useCallback((next: MasterSaveStatus) => {
    statusRef.current = next
    setStatus(next)
  }, [])

  const clearTimers = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (maxWaitRef.current) clearTimeout(maxWaitRef.current)
    debounceRef.current = null
    maxWaitRef.current = null
  }, [])

  const persistDraft = useCallback(
    async (snapshot: MasterResumeData, baseVersion: number) => {
      await putMasterDraft({
        key: `${userId}:${snapshot.resume.id}`,
        userId,
        resumeId: snapshot.resume.id,
        baseVersion,
        data: snapshot,
        updatedAt: Date.now(),
      })
    },
    [userId],
  )

  const schedule = useCallback(
    (delay = 700) => {
      clearTimers()
      debounceRef.current = setTimeout(() => {
        void flushRef.current()
      }, delay)
      if (delay > 0) {
        maxWaitRef.current = setTimeout(() => {
          void flushRef.current()
        }, 3_000)
      }
    },
    [clearTimers],
  )

  const flush = useCallback(async () => {
    if (
      inFlightRef.current ||
      conflictRef.current ||
      revisionRef.current <= savedRevisionRef.current
    ) {
      return
    }
    clearTimers()
    inFlightRef.current = true
    const revision = revisionRef.current
    const snapshot = dataRef.current
    const baseVersion = versionRef.current
    setSaveStatus('saving')

    await persistDraft(snapshot, baseVersion)
    try {
      const result = await apiFetch<SaveMasterResult>('/api/master-resume', {
        method: 'PUT',
        body: JSON.stringify({
          data: snapshot,
          expectedVersion: baseVersion,
          mutationId: requestId(),
        }),
      })
      versionRef.current = result.version
      savedRevisionRef.current = revision
      retryCountRef.current = 0
      if (revisionRef.current === revision) {
        dataRef.current = result.data
        setData(result.data)
        setSaveStatus('saved')
        await deleteMasterDraft(userId, snapshot.resume.id)
      } else {
        setSaveStatus('dirty')
        scheduleRef.current(0)
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        conflictRef.current = true
        setSaveStatus('conflict')
        try {
          const latest =
            await apiFetch<MasterResumeSnapshot>('/api/master-resume')
          setServerSnapshot(latest)
        } catch {
          setServerSnapshot(null)
        }
      } else if (retryCountRef.current < 2) {
        retryCountRef.current += 1
        setSaveStatus('dirty')
        scheduleRef.current(1_500 * 2 ** retryCountRef.current)
      } else {
        setSaveStatus('error')
      }
    } finally {
      inFlightRef.current = false
    }
  }, [clearTimers, persistDraft, setSaveStatus, userId])

  const update = useCallback(
    (updater: (current: MasterResumeData) => MasterResumeData) => {
      const next = updater(dataRef.current)
      if (next === dataRef.current) return
      dataRef.current = next
      revisionRef.current += 1
      retryCountRef.current = 0
      setData(next)
      if (!conflictRef.current) {
        setSaveStatus('dirty')
        scheduleRef.current()
      }
    },
    [setSaveStatus],
  )

  useEffect(() => {
    let cancelled = false
    async function recover() {
      const draft = await getMasterDraft(userId, initial.data.resume.id)
      if (!draft || cancelled) return
      if (JSON.stringify(draft.data) === JSON.stringify(initial.data)) {
        await deleteMasterDraft(userId, draft.data.resume.id)
        return
      }
      dataRef.current = draft.data
      revisionRef.current += 1
      setData(draft.data)
      if (draft.baseVersion === versionRef.current) {
        setSaveStatus('dirty')
        scheduleRef.current(0)
      } else {
        conflictRef.current = true
        setSaveStatus('conflict')
        setServerSnapshot(initial)
      }
    }
    void recover()
    return () => {
      cancelled = true
    }
  }, [initial, setSaveStatus, userId])

  useEffect(() => {
    if (status !== 'dirty' && status !== 'error' && status !== 'conflict') {
      return
    }
    const id = setTimeout(() => {
      void persistDraft(data, versionRef.current)
    }, 250)
    return () => clearTimeout(id)
  }, [data, persistDraft, status])

  useEffect(() => {
    if (status === 'saved') return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [status])

  useEffect(
    () => () => {
      clearTimers()
    },
    [clearTimers],
  )

  const retry = useCallback(() => {
    if (conflictRef.current) return
    retryCountRef.current = 0
    setSaveStatus('dirty')
    scheduleRef.current(0)
  }, [setSaveStatus])

  const loadServer = useCallback(async () => {
    const latest =
      serverSnapshot ??
      (await apiFetch<MasterResumeSnapshot>('/api/master-resume'))
    conflictRef.current = false
    retryCountRef.current = 0
    versionRef.current = latest.version
    savedRevisionRef.current = revisionRef.current
    dataRef.current = latest.data
    setData(latest.data)
    setServerSnapshot(null)
    setSaveStatus('saved')
    await deleteMasterDraft(userId, latest.data.resume.id)
  }, [serverSnapshot, setSaveStatus, userId])

  const overwriteWithServer = useCallback(() => {
    if (!serverSnapshot) return
    conflictRef.current = false
    retryCountRef.current = 0
    versionRef.current = serverSnapshot.version
    setServerSnapshot(null)
    setSaveStatus('dirty')
    scheduleRef.current(0)
  }, [serverSnapshot, setSaveStatus])

  useEffect(() => {
    scheduleRef.current = schedule
  }, [schedule])

  useEffect(() => {
    flushRef.current = flush
  }, [flush])

  return {
    data,
    status,
    serverSnapshot,
    update,
    retry,
    loadServer,
    overwriteWithServer,
  }
}

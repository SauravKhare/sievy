'use client'

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'

import type {
  Company,
  DashboardData,
  JobApplication,
  JobDetail,
  MasterResumeSnapshot,
  SaveMasterInput,
  SaveMasterResult,
  SaveTailoredInput,
  StandaloneTailoredSummary,
  TailoredSaveResult,
  TailoredSeriesDetail,
  UpdateJobInput,
} from '@/lib/types'

import { apiFetch, jsonRequest } from './api'

export const queryKeys = {
  master: ['master-resume'] as const,
  jobs: ['jobs', 'list'] as const,
  job: (id: string) => ['jobs', 'detail', id] as const,
  companies: ['companies'] as const,
  dashboard: ['dashboard'] as const,
  standalone: ['tailored', 'standalone'] as const,
  series: (id: string) => ['tailored', 'series', id] as const,
}

function replaceJobInLists(queryClient: QueryClient, job: JobApplication) {
  queryClient.setQueriesData<{ jobs: JobApplication[]; companies: Company[] }>(
    { queryKey: queryKeys.jobs },
    (current) =>
      current
        ? {
            ...current,
            jobs: current.jobs.map((item) => (item.id === job.id ? job : item)),
          }
        : current,
  )
}

export function useMasterResume(initialData: MasterResumeSnapshot) {
  return useQuery({
    queryKey: queryKeys.master,
    queryFn: () => apiFetch<MasterResumeSnapshot>('/api/master-resume'),
    initialData,
  })
}

export function useSaveMaster() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SaveMasterInput) =>
      apiFetch<SaveMasterResult>('/api/master-resume', {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKeys.master, result)
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
    },
  })
}

export function useJobsData(initialData?: {
  jobs: JobApplication[]
  companies: Company[]
}) {
  return useQuery({
    queryKey: queryKeys.jobs,
    queryFn: () =>
      apiFetch<{ jobs: JobApplication[]; companies: Company[] }>('/api/jobs'),
    initialData,
  })
}

export function useJobDetail(
  id: string,
  initialData?: JobDetail,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.job(id),
    queryFn: () => apiFetch<JobDetail>(`/api/jobs/${id}`),
    initialData,
    enabled: enabled && Boolean(id),
  })
}

export function useCompanies(initialData?: Company[]) {
  return useQuery({
    queryKey: queryKeys.companies,
    queryFn: () => apiFetch<Company[]>('/api/companies'),
    initialData,
  })
}

export function useDashboard(initialData?: DashboardData) {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiFetch<DashboardData>('/api/dashboard'),
    initialData,
  })
}

export function useStandaloneSeries(initialData?: StandaloneTailoredSummary[]) {
  return useQuery({
    queryKey: queryKeys.standalone,
    queryFn: () => apiFetch<StandaloneTailoredSummary[]>('/api/tailored'),
    initialData,
  })
}

export function useTailoredSeries(
  id: string,
  initialData?: TailoredSeriesDetail,
) {
  return useQuery({
    queryKey: queryKeys.series(id),
    queryFn: () => apiFetch<TailoredSeriesDetail>(`/api/tailored/${id}`),
    initialData,
  })
}

export function useCreateJob() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: unknown) =>
      apiFetch<JobDetail>('/api/jobs', jsonRequest('POST', input)),
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.job(detail.job.id), detail)
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      void queryClient.invalidateQueries({ queryKey: queryKeys.companies })
    },
  })
}

export function useUpdateJob() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateJobInput }) =>
      apiFetch<JobDetail>(`/api/jobs/${id}`, jsonRequest('PATCH', input)),
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.job(detail.job.id), detail)
      replaceJobInLists(queryClient, detail.job)
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      void queryClient.invalidateQueries({ queryKey: queryKeys.companies })
    },
  })
}

export function useDeleteJob() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ ok: true }>(`/api/jobs/${id}`, { method: 'DELETE' }),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.job(id) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useChangeJobStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      status,
      note,
      expectedVersion,
      mutationId,
    }: {
      id: string
      status: JobApplication['status']
      note: string
      expectedVersion: number
      mutationId: string
    }) =>
      apiFetch<JobDetail>(
        `/api/jobs/${id}/status`,
        jsonRequest('POST', { status, note, expectedVersion, mutationId }),
      ),
    onMutate: async ({ id, status, note, expectedVersion }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.job(id) })
      const previous = queryClient.getQueryData<JobDetail>(queryKeys.job(id))
      if (previous) {
        const now = new Date().toISOString()
        const optimistic: JobDetail = {
          ...previous,
          job: {
            ...previous.job,
            status,
            statusChangedAt: now,
            version: previous.job.version + 1,
          },
          history: [
            ...previous.history,
            {
              id: `optimistic-${Date.now()}`,
              jobApplicationId: id,
              status,
              changedAt: now,
              note: note.trim() || undefined,
            },
          ],
        }
        queryClient.setQueryData(queryKeys.job(id), optimistic)
        replaceJobInLists(queryClient, optimistic.job)
      }
      return { previous, expectedVersion }
    },
    onError: (_error, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.job(variables.id), context.previous)
        replaceJobInLists(queryClient, context.previous.job)
      }
    },
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.job(detail.job.id), detail)
      replaceJobInLists(queryClient, detail.job)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
    },
  })
}

export function useSaveInterview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: unknown }) =>
      apiFetch<JobDetail>(
        `/api/jobs/${id}/interviews`,
        jsonRequest('POST', input),
      ),
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.job(detail.job.id), detail)
    },
  })
}

export function useDeleteInterview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, jobId }: { id: string; jobId: string }) =>
      apiFetch<{ ok: true }>(`/api/interviews/${id}`, {
        method: 'DELETE',
      }).then(() => jobId),
    onSuccess: (jobId) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.job(jobId),
      })
    },
  })
}

export function useSaveContact() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: unknown }) =>
      apiFetch<JobDetail>(
        `/api/jobs/${id}/contacts`,
        jsonRequest('POST', input),
      ),
    onSuccess: (detail) => {
      queryClient.setQueryData(queryKeys.job(detail.job.id), detail)
    },
  })
}

export function useDeleteContact() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, jobId }: { id: string; jobId: string }) =>
      apiFetch<{ ok: true }>(`/api/contacts/${id}`, { method: 'DELETE' }).then(
        () => jobId,
      ),
    onSuccess: (jobId) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.job(jobId),
      })
    },
  })
}

export function useSaveTailored() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SaveTailoredInput) =>
      apiFetch<TailoredSaveResult>(
        input.seriesId
          ? `/api/tailored/${input.seriesId}/versions`
          : '/api/tailored',
        jsonRequest('POST', input),
      ),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKeys.series(result.series.id), result)
      void queryClient.invalidateQueries({ queryKey: queryKeys.standalone })
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      if (result.series.jobApplicationId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.job(result.series.jobApplicationId),
        })
      }
    },
  })
}

export function useCreateCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: unknown) =>
      apiFetch<Company>('/api/companies', jsonRequest('POST', input)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.companies })
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useUpdateCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: unknown }) =>
      apiFetch<Company>(`/api/companies/${id}`, jsonRequest('PUT', input)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.companies })
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

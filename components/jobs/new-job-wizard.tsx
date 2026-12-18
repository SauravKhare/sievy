'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileText,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { Combobox } from '@/components/app/combobox'
import { CurrencyInput, CurrencySelect } from '@/components/app/currency-input'
import { DatePicker } from '@/components/app/date-picker'
import { EmptyState } from '@/components/app/empty-state'
import { Field } from '@/components/app/field'
import { ResumePreviewCard } from '@/components/app/resume-preview-card'
import { Section } from '@/components/app/section'
import { PageHeading } from '@/components/app/page-heading'
import { SelectField } from '@/components/app/select-field'
import { TailoringEditor } from '@/components/editor/tailoring-editor'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  EMPLOYMENT_TYPE_LABELS,
  SALARY_PERIOD_LABELS,
  WORK_MODE_LABELS,
} from '@/lib/constants'
import {
  useChangeJobStatus,
  useCompanies,
  useCreateJob,
  useSaveTailored,
  useUpdateJob,
} from '@/lib/client/hooks'
import { detectCurrency } from '@/lib/currency'
import { createId } from '@/lib/id'
import { SKILL_SUGGESTIONS } from '@/lib/skills-catalog'
import { skillsMatch } from '@/lib/skills'
import { hasMaster, tailoredFromMaster } from '@/lib/tailoring'
import type {
  Company,
  EmploymentType,
  JobDetail,
  MasterResumeSnapshot,
  SalaryPeriod,
  TailoredResumeData,
  WorkMode,
} from '@/lib/types'
import { cn } from '@/lib/utils'

const STEPS = ['Details', 'Job description', 'Tailor', 'Download'] as const

const WORK_MODE_OPTIONS = (Object.keys(WORK_MODE_LABELS) as WorkMode[]).map(
  (value) => ({ value, label: WORK_MODE_LABELS[value] }),
)
const EMPLOYMENT_OPTIONS = (
  Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]
).map((value) => ({ value, label: EMPLOYMENT_TYPE_LABELS[value] }))
const PERIOD_OPTIONS = (
  Object.keys(SALARY_PERIOD_LABELS) as SalaryPeriod[]
).map((value) => ({ value, label: SALARY_PERIOD_LABELS[value] }))

interface SkillRow {
  name: string
  required: boolean
}

export function NewJobWizard({
  initialMaster,
  initialCompanies,
  initialJob,
}: {
  initialMaster: MasterResumeSnapshot
  initialCompanies: Company[]
  initialJob?: JobDetail
}) {
  const router = useRouter()
  const master = initialMaster.data
  const companiesQuery = useCompanies(initialCompanies)
  const companies = companiesQuery.data ?? initialCompanies
  const existingJob = initialJob?.job
  const existingJobSkills = initialJob?.skills ?? []
  const tailored = initialJob?.tailored ?? []
  const createJob = useCreateJob()
  const updateJob = useUpdateJob()
  const saveTailored = useSaveTailored()
  const changeStatus = useChangeJobStatus()
  const [newJobId] = useState(() => createId())
  const [savedJobId, setSavedJobId] = useState(existingJob?.id)
  const [savedJobVersion, setSavedJobVersion] = useState(
    existingJob?.version ?? 1,
  )
  const existingSeries = tailored[0]
  const [seriesId, setSeriesId] = useState<string | undefined>(
    existingSeries?.tailoredResumeId,
  )
  const [seriesVersion, setSeriesVersion] = useState(
    existingSeries?.version ?? 0,
  )

  const [step, setStep] = useState(0)
  const [companyName, setCompanyName] = useState(
    () =>
      companies.find((company) => company.id === existingJob?.companyId)
        ?.name ?? '',
  )
  const [position, setPosition] = useState(existingJob?.position ?? '')
  const [jobUrl, setJobUrl] = useState(existingJob?.jobUrl ?? '')
  const [location, setLocation] = useState(existingJob?.location ?? '')
  const [workMode, setWorkMode] = useState<WorkMode | ''>(
    existingJob?.workMode ?? '',
  )
  const [employmentType, setEmploymentType] = useState<EmploymentType | ''>(
    existingJob?.employmentType ?? '',
  )
  const [source, setSource] = useState(existingJob?.source ?? '')
  const [appliedDate, setAppliedDate] = useState(existingJob?.appliedDate ?? '')
  const [salaryMin, setSalaryMin] = useState(
    existingJob?.salaryMin ? String(existingJob.salaryMin) : '',
  )
  const [salaryMax, setSalaryMax] = useState(
    existingJob?.salaryMax ? String(existingJob.salaryMax) : '',
  )
  const [currency, setCurrency] = useState(
    existingJob?.salaryCurrency ?? detectCurrency(),
  )
  const [salaryPeriod, setSalaryPeriod] = useState<SalaryPeriod>(
    existingJob?.salaryPeriod ?? 'yearly',
  )
  const [expectedSalary, setExpectedSalary] = useState(
    existingJob?.expectedSalary ? String(existingJob.expectedSalary) : '',
  )
  const [equity, setEquity] = useState(existingJob?.equity ?? '')
  const [bonus, setBonus] = useState(existingJob?.bonus ?? '')
  const [benefits, setBenefits] = useState(existingJob?.benefits ?? '')
  const [nextFollowUpDate, setNextFollowUpDate] = useState(
    existingJob?.nextFollowUpDate ?? '',
  )
  const [notes, setNotes] = useState(existingJob?.notes ?? '')

  const [jobDescription, setJobDescription] = useState(
    existingJob?.jobDescription ?? '',
  )
  const [skills, setSkills] = useState<SkillRow[]>(() => {
    if (!existingJob) return []
    return existingJobSkills.map((row) => ({
      name: row.name,
      required: row.required,
    }))
  })

  const [data, setData] = useState<TailoredResumeData | null>(null)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (savedJobId && !dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    const onClick = (event: MouseEvent) => {
      if (!event.cancelable || event.defaultPrevented || event.button !== 0)
        return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return
      const anchor = (event.target as HTMLElement | null)?.closest('a')
      if (!anchor) return
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const target = new URL(anchor.href, window.location.href)
      if (target.origin !== window.location.origin) return
      if (
        target.pathname === window.location.pathname &&
        target.search === window.location.search
      )
        return
      event.preventDefault()
      if (window.confirm('Leave without saving this application?')) {
        router.push(`${target.pathname}${target.search}${target.hash}`)
      }
    }
    window.addEventListener('beforeunload', warn)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty, router, savedJobId])

  const [fileName, setFileName] = useState(() => {
    const prior = existingJob
      ? tailored
          .filter((row) => row.jobApplicationId === existingJob.id)
          .sort((a, b) => b.version - a.version)[0]?.fileName
      : undefined
    if (prior) return prior
    const base = (companyName || position)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
    return base ? `${base}-resume.pdf` : 'resume.pdf'
  })
  const [generating, setGenerating] = useState(false)

  const companyOptions = useMemo(
    () =>
      companies.map((company) => ({
        value: company.name,
        label: company.name,
      })),
    [companies],
  )

  if (!hasMaster(master)) {
    return (
      <div className="space-y-7">
        <PageHeading eyebrow="New application" title="New job" />
        <EmptyState
          icon={<FileText />}
          title="Build your master resume first"
          description="Tailoring copies your master, so it needs to exist before you can track a job and tailor a resume."
          action={
            <Link
              href="/onboarding"
              className={cn(buttonVariants({ variant: 'outline' }))}
            >
              Build your master
            </Link>
          }
        />
      </div>
    )
  }

  function ensureTailored() {
    if (data) return
    const latest = existingJob
      ? tailored
          .filter((row) => row.jobApplicationId === existingJob.id)
          .sort((a, b) => b.version - a.version)[0]
      : undefined
    setData(latest ? structuredClone(latest.data) : tailoredFromMaster(master))
  }

  function goNext() {
    const next = Math.min(step + 1, STEPS.length - 1)
    if (next >= 2) ensureTailored()
    setStep(next)
  }

  function goBack() {
    setStep((current) => Math.max(0, current - 1))
  }

  const detailsValid =
    companyName.trim().length > 0 && position.trim().length > 0

  function addSkill(name: string) {
    if (skills.some((row) => skillsMatch(row.name, name))) return
    setSkills((current) => [...current, { name, required: true }])
  }

  function handleDataChange(next: TailoredResumeData) {
    setData(next)
    setDirty(true)
  }

  function detailsPatch() {
    return {
      position: position.trim(),
      jobDescription: jobDescription || undefined,
      jobUrl: jobUrl || undefined,
      location: location || undefined,
      workMode: workMode || undefined,
      employmentType: employmentType || undefined,
      salaryMin: salaryMin ? Number(salaryMin) : undefined,
      salaryMax: salaryMax ? Number(salaryMax) : undefined,
      salaryCurrency: currency,
      salaryPeriod,
      expectedSalary: expectedSalary ? Number(expectedSalary) : undefined,
      equity: equity || undefined,
      bonus: bonus || undefined,
      benefits: benefits || undefined,
      source: source || undefined,
      appliedDate: appliedDate || undefined,
      nextFollowUpDate: nextFollowUpDate || undefined,
      notes: notes || undefined,
    }
  }

  async function saveJob(): Promise<JobDetail> {
    if (!detailsValid) throw new Error('Add a company and position first')
    const mutationId = crypto.randomUUID()
    if (savedJobId) {
      const detail = await updateJob.mutateAsync({
        id: savedJobId,
        input: {
          ...detailsPatch(),
          id: savedJobId,
          companyName: companyName.trim(),
          position: position.trim(),
          skills,
          expectedVersion: savedJobVersion,
          mutationId,
        },
      })
      setSavedJobVersion(detail.job.version)
      return detail
    }
    const detail = await createJob.mutateAsync({
      ...detailsPatch(),
      id: newJobId,
      companyName: companyName.trim(),
      position: position.trim(),
      skills,
    })
    setSavedJobId(detail.job.id)
    setSavedJobVersion(detail.job.version)
    return detail
  }

  async function saveVersion(jobId: string) {
    if (!data) return
    const result = await saveTailored.mutateAsync({
      id: createId(),
      seriesId,
      jobApplicationId: jobId,
      expectedVersion: seriesVersion,
      data,
      fileName: fileName.trim(),
      mutationId: crypto.randomUUID(),
    })
    setSeriesId(result.series.id)
    setSeriesVersion(result.series.currentVersion)
    setDirty(false)
  }

  async function downloadAndMarkApplied() {
    if (!data || !fileName.trim()) return
    setGenerating(true)
    try {
      const detail = await saveJob()
      if (dirty || !seriesId) {
        await saveVersion(detail.job.id)
      }
      const { downloadResumePdf } = await import('@/lib/pdf/ats-document')
      await downloadResumePdf(data, fileName.trim())
      if (detail.job.status !== 'applied') {
        await changeStatus.mutateAsync({
          id: detail.job.id,
          status: 'applied',
          note: 'Applied with tailored resume.',
          expectedVersion: detail.job.version,
          mutationId: crypto.randomUUID(),
        })
      }
      toast('Resume downloaded. Application marked applied.')
      router.push(`/jobs/${detail.job.id}`)
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not save or generate the PDF. Try again.',
      )
    } finally {
      setGenerating(false)
    }
  }

  async function saveAsDraft() {
    if (!detailsValid) return
    setGenerating(true)
    try {
      const detail = await saveJob()
      if (data && (dirty || !seriesId)) {
        await saveVersion(detail.job.id)
      }
      toast('Draft saved. Not marked as applied.')
      router.push(`/jobs/${detail.job.id}`)
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not save the draft. Try again.',
      )
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="max-w-[68rem] space-y-7">
      <PageHeading
        eyebrow={existingJob ? 'Edit application' : 'New application'}
        title={
          existingJob ? 'Update and tailor' : 'Track a job and tailor a resume'
        }
        actions={
          <Link
            href="/jobs"
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex items-center gap-1.5 rounded-md text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" /> Cancel
          </Link>
        }
      />

      <ol className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {STEPS.map((label, index) => {
          const done = index < step
          const active = index === step
          return (
            <li key={label} className="flex items-center gap-2.5">
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-full border text-xs font-medium',
                  done &&
                    'bg-primary text-primary-foreground border-transparent',
                  active && 'border-focus text-focus',
                  !done && !active && 'text-muted-foreground',
                )}
              >
                {done ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  'text-sm',
                  active ? 'font-medium' : 'text-muted-foreground',
                )}
              >
                {label}
              </span>
              {index < STEPS.length - 1 ? (
                <span className="bg-border mx-1 hidden h-px w-8 sm:block" />
              ) : null}
            </li>
          )
        })}
      </ol>

      <div>
        {step === 0 ? (
          <div className="space-y-6">
            <Section title="Role" collapsible={false}>
              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <Field label="Company">
                  <Combobox
                    options={companyOptions}
                    value={companyName}
                    onSelect={setCompanyName}
                    onCreate={setCompanyName}
                    placeholder="Select or add a company"
                    searchPlaceholder="Search companies..."
                    createLabel="Use"
                  />
                </Field>
                <Field label="Position">
                  <Input
                    value={position}
                    onChange={(event) => setPosition(event.target.value)}
                  />
                </Field>
                <Field label="Location">
                  <Input
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                  />
                </Field>
                <Field label="Work mode">
                  <SelectField
                    value={workMode}
                    onChange={(value) => setWorkMode(value as WorkMode)}
                    options={WORK_MODE_OPTIONS}
                    placeholder="Select"
                  />
                </Field>
                <Field label="Employment type">
                  <SelectField
                    value={employmentType}
                    onChange={(value) =>
                      setEmploymentType(value as EmploymentType)
                    }
                    options={EMPLOYMENT_OPTIONS}
                    placeholder="Select"
                  />
                </Field>
                <Field label="Source">
                  <Input
                    value={source}
                    placeholder="LinkedIn, referral, company site"
                    onChange={(event) => setSource(event.target.value)}
                  />
                </Field>
                <Field label="Job URL">
                  <Input
                    value={jobUrl}
                    placeholder="company.com/jobs/role"
                    onChange={(event) => setJobUrl(event.target.value)}
                  />
                </Field>
                <Field label="Applied date">
                  <DatePicker
                    value={appliedDate}
                    placeholder="Not applied yet"
                    onChange={(value) => setAppliedDate(value ?? '')}
                  />
                </Field>
                <Field label="Next follow-up">
                  <DatePicker
                    value={nextFollowUpDate}
                    placeholder="No follow-up"
                    onChange={(value) => setNextFollowUpDate(value ?? '')}
                  />
                </Field>
              </div>
            </Section>

            <Section title="Compensation" collapsible={false}>
              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <Field label="Salary min">
                  <CurrencyInput
                    value={salaryMin}
                    onChange={setSalaryMin}
                    currency={currency}
                    placeholder="0"
                  />
                </Field>
                <Field label="Salary max">
                  <CurrencyInput
                    value={salaryMax}
                    onChange={setSalaryMax}
                    currency={currency}
                    placeholder="0"
                  />
                </Field>
                <Field label="Currency">
                  <CurrencySelect
                    value={currency}
                    onChange={setCurrency}
                    aria-label="Currency"
                  />
                </Field>
                <Field label="Salary period">
                  <SelectField
                    value={salaryPeriod}
                    onChange={(value) => setSalaryPeriod(value as SalaryPeriod)}
                    options={PERIOD_OPTIONS}
                  />
                </Field>
                <Field label="Expected salary" className="sm:col-span-2">
                  <CurrencyInput
                    value={expectedSalary}
                    onChange={setExpectedSalary}
                    currency={currency}
                    placeholder="0"
                  />
                </Field>
                <Field label="Equity">
                  <Input
                    value={equity}
                    onChange={(event) => setEquity(event.target.value)}
                  />
                </Field>
                <Field label="Bonus">
                  <Input
                    value={bonus}
                    onChange={(event) => setBonus(event.target.value)}
                  />
                </Field>
                <Field label="Benefits" className="sm:col-span-2">
                  <Input
                    value={benefits}
                    onChange={(event) => setBenefits(event.target.value)}
                  />
                </Field>
              </div>
            </Section>

            <Section title="Notes" collapsible={false}>
              <Textarea
                aria-label="Notes"
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </Section>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-6">
            <Field label="Job description">
              <Textarea
                rows={12}
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                placeholder="Paste the full job description here."
              />
            </Field>
            <div>
              <h3 className="text-panel-title font-semibold">
                Required skills
              </h3>
              <ul className="mt-4 space-y-2">
                {skills.map((row, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <span className="flex-1 font-mono text-xs">{row.name}</span>
                    <label className="text-muted-foreground flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={row.required}
                        onChange={(event) => {
                          const next = skills.slice()
                          next[index] = {
                            ...row,
                            required: event.target.checked,
                          }
                          setSkills(next)
                        }}
                      />
                      Required
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Remove ${row.name}`}
                      onClick={() =>
                        setSkills(skills.filter((_, i) => i !== index))
                      }
                    >
                      <X className="size-3" />
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 max-w-xs">
                <Combobox
                  options={SKILL_SUGGESTIONS.filter(
                    (name) =>
                      !skills.some((row) => skillsMatch(row.name, name)),
                  ).map((name) => ({ value: name, label: name }))}
                  onSelect={addSkill}
                  onCreate={addSkill}
                  placeholder="Add a skill"
                  searchPlaceholder="Search skills..."
                  createLabel="Add"
                />
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-6">
            <p className="text-muted-foreground text-sm">
              Edit a copy of your master. Your master never changes.
            </p>
            {data ? (
              <TailoringEditor
                data={data}
                onChange={handleDataChange}
                jd={jobDescription}
                jobSkills={skills}
                master={master}
              />
            ) : null}
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid max-w-4xl gap-6 lg:grid-cols-[minmax(0,1fr)_28rem]">
            <div className="space-y-4">
              <Field label="File name">
                <Input
                  value={fileName}
                  onChange={(event) => setFileName(event.target.value)}
                />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!detailsValid || generating}
                  onClick={() => void saveAsDraft()}
                >
                  Save
                </Button>
                <Button
                  type="button"
                  disabled={generating || !fileName.trim() || !data}
                  onClick={() => void downloadAndMarkApplied()}
                >
                  <Download className="size-4" />
                  {generating ? 'Generating…' : 'Download and mark applied'}
                </Button>
              </div>
              <p className="text-muted-foreground text-sm">
                Save keeps this job as a draft so you can download the resume
                later. Downloading marks it applied.
              </p>
            </div>
            {data ? (
              <ResumePreviewCard
                data={data}
                label="Resume preview"
                className="max-w-md"
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={goBack}
          disabled={step === 0}
        >
          <ArrowLeft className="size-3.5" /> Back
        </Button>
        <div className="flex items-center gap-2">
          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void saveAsDraft()}
              disabled={!detailsValid}
            >
              Save as draft
            </Button>
          ) : null}
          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              onClick={goNext}
              disabled={step === 0 && !detailsValid}
            >
              Next <ArrowRight className="size-3.5" />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

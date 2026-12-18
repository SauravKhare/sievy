import {
  DEFAULT_HEADER_FIELDS,
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
} from '@/lib/constants'
import type { TailoredResume, TailoredResumeData } from '@/lib/types'

const CONTACT = {
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  phone: '+1 (415) 555-0148',
  location: 'San Francisco, CA',
  linkedin: 'linkedin.com/in/janedoe',
  github: 'github.com/janedoe',
  website: 'janedoe.dev',
}

export function buildTailoredData(
  overrides: Partial<TailoredResumeData> = {},
): TailoredResumeData {
  const base: TailoredResumeData = {
    headline: 'Senior Backend Engineer',
    summary:
      'Backend engineer with eight years building payment and infrastructure systems at scale. Focused on reliability, clear APIs, and measurable performance.',
    contact: CONTACT,
    experience: [
      {
        company: 'Acme',
        title: 'Senior Backend Engineer',
        location: 'San Francisco, CA',
        startDate: '2022-03',
        current: true,
        description:
          '- Led the redesign of the payments ledger, cutting reconciliation time from hours to under a minute.\n- Built an idempotent webhook pipeline handling 4M events per day with zero double-charges.\n- Mentored four engineers and introduced a service ownership model.',
      },
      {
        company: 'Northwind Labs',
        title: 'Backend Engineer',
        location: 'Remote',
        startDate: '2020-01',
        endDate: '2022-02',
        current: false,
        description:
          '- Built scheduling and billing APIs in Go and PostgreSQL.\n- Reduced p95 latency by 38% through query and caching changes.',
      },
    ],
    education: [
      {
        school: 'University of British Columbia',
        degree: 'BSc',
        field: 'Computer Science',
        location: 'Vancouver, BC',
        startDate: '2014-09',
        endDate: '2018-05',
      },
    ],
    skills: [
      { name: 'TypeScript', category: 'Languages', level: 'expert' },
      { name: 'Go', category: 'Languages', level: 'proficient' },
      { name: 'PostgreSQL', category: 'Databases', level: 'proficient' },
      { name: 'Kubernetes', category: 'Cloud & DevOps', level: 'working' },
    ],
    projects: [
      {
        name: 'Ledger Sandbox',
        description: 'A small double-entry ledger for testing payment flows.',
        techStack: ['TypeScript', 'PostgreSQL'],
        link: 'github.com/janedoe/ledger',
      },
    ],
    certifications: [],
    languages: [{ name: 'English', proficiency: 'Native' }],
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    sectionVisibility: { ...DEFAULT_SECTION_VISIBILITY },
    headerFields: { ...DEFAULT_HEADER_FIELDS },
  }
  return { ...base, ...overrides }
}

function sampleResume(
  id: string,
  version: number,
  data: TailoredResumeData,
): TailoredResume {
  return {
    id,
    userId: 'sample-profile',
    tailoredResumeId: `series-${id}`,
    resumeId: 'sample-master',
    version,
    data,
    fileName: 'jane-doe-resume.pdf',
    createdAt: '2026-06-08T09:40:00.000Z',
    updatedAt: '2026-06-08T09:40:00.000Z',
  }
}

export const tailoredResumes: TailoredResume[] = [
  sampleResume('sample-1', 1, buildTailoredData()),
  sampleResume(
    'sample-2',
    2,
    buildTailoredData({
      headline: 'Backend Engineer, Payments',
      summary:
        'Backend engineer with eight years building payment infrastructure and distributed systems. Focused on correctness, idempotency, and measurable latency wins.',
    }),
  ),
  sampleResume(
    'sample-3',
    1,
    buildTailoredData({
      headline: 'Platform Engineer',
      summary:
        'Backend and platform engineer with strong TypeScript and Go, focused on developer experience and reliable infrastructure.',
    }),
  ),
]

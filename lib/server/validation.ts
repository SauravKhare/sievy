import { z } from 'zod'

const uuid = z.string().uuid()
const optionalText = z.string().trim().max(20_000).optional()
const sortOrder = z.number().int().min(0).max(10_000)

export const applicationStatusSchema = z.enum([
  'saved',
  'applied',
  'heard_back',
  'interviewing',
  'rejected',
  'offer',
])
export const workModeSchema = z.enum(['remote', 'hybrid', 'onsite'])
export const employmentTypeSchema = z.enum([
  'full_time',
  'part_time',
  'contract',
  'internship',
])
export const salaryPeriodSchema = z.enum(['hourly', 'monthly', 'yearly'])
export const skillLevelSchema = z.enum([
  'beginner',
  'working',
  'proficient',
  'expert',
])
export const interviewTypeSchema = z.enum([
  'phone',
  'technical',
  'onsite',
  'virtual',
])
export const sectionKeySchema = z.enum([
  'summary',
  'contact',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
])

const contactSchema = z
  .object({
    fullName: optionalText,
    email: optionalText,
    phone: optionalText,
    location: optionalText,
    linkedin: optionalText,
    github: optionalText,
    website: optionalText,
    portfolio: optionalText,
  })
  .default({})

const headerFieldsSchema = z
  .object({
    headline: z.boolean(),
    location: z.boolean(),
    phone: z.boolean(),
    email: z.boolean(),
    links: z.boolean(),
  })
  .default({
    headline: true,
    location: true,
    phone: true,
    email: true,
    links: true,
  })

const visibilitySchema = z.record(sectionKeySchema, z.boolean())

export const masterResumeDataSchema = z.object({
  resume: z.object({
    id: uuid,
    userId: z.string().min(1),
    headline: z.string().max(500).default(''),
    summary: z.string().max(50_000).default(''),
    contact: contactSchema,
    templateId: z.string().min(1).max(100).default('ats-single'),
    headerFields: headerFieldsSchema.optional(),
    sectionVisibility: visibilitySchema.optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
  experience: z
    .array(
      z.object({
        id: uuid,
        resumeId: uuid,
        company: z.string().max(500).default(''),
        title: z.string().max(500).default(''),
        location: optionalText,
        startDate: optionalText,
        endDate: optionalText,
        current: z.boolean(),
        description: optionalText,
        sortOrder,
      }),
    )
    .max(500),
  education: z
    .array(
      z.object({
        id: uuid,
        resumeId: uuid,
        school: z.string().max(500).default(''),
        degree: optionalText,
        field: optionalText,
        location: optionalText,
        startDate: optionalText,
        endDate: optionalText,
        gpa: optionalText,
        sortOrder,
      }),
    )
    .max(500),
  skills: z
    .array(
      z.object({
        id: uuid,
        resumeId: uuid,
        name: z.string().trim().min(1).max(200),
        normalized: z.string().min(1).max(250),
        category: optionalText,
        level: skillLevelSchema.optional(),
        sortOrder,
      }),
    )
    .max(1000),
  projects: z
    .array(
      z.object({
        id: uuid,
        resumeId: uuid,
        name: z.string().max(500).default(''),
        description: optionalText,
        techStack: z.array(z.string().max(200)).max(200),
        link: optionalText,
        sortOrder,
      }),
    )
    .max(500),
  certifications: z
    .array(
      z.object({
        id: uuid,
        resumeId: uuid,
        name: z.string().max(500).default(''),
        issuer: optionalText,
        issuedDate: optionalText,
        link: optionalText,
        sortOrder,
      }),
    )
    .max(500),
  languages: z
    .array(
      z.object({
        id: uuid,
        resumeId: uuid,
        name: z.string().max(200).default(''),
        proficiency: optionalText,
        sortOrder,
      }),
    )
    .max(500),
})

export const saveMasterSchema = z.object({
  data: masterResumeDataSchema,
  expectedVersion: z.number().int().positive(),
  mutationId: z.string().min(1).max(200),
})

const skillInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  required: z.boolean(),
})

const nullableNumber = z.number().finite().nonnegative().optional().nullable()
const nullableText = z.string().trim().max(50_000).optional().nullable()

export const createJobSchema = z.object({
  id: uuid.optional(),
  companyName: z.string().trim().min(1).max(500),
  position: z.string().trim().min(1).max(500),
  jobDescription: nullableText,
  jobUrl: nullableText,
  location: nullableText,
  workMode: workModeSchema.optional().nullable(),
  employmentType: employmentTypeSchema.optional().nullable(),
  salaryMin: nullableNumber,
  salaryMax: nullableNumber,
  salaryCurrency: z.string().trim().max(10).optional().nullable(),
  salaryPeriod: salaryPeriodSchema.optional().nullable(),
  expectedSalary: nullableNumber,
  equity: nullableText,
  bonus: nullableText,
  benefits: nullableText,
  source: nullableText,
  appliedDate: nullableText,
  nextFollowUpDate: nullableText,
  notes: nullableText,
  status: applicationStatusSchema.optional(),
  skills: z.array(skillInputSchema).max(500).optional(),
})

export const updateJobSchema = createJobSchema.partial().extend({
  id: uuid,
  expectedVersion: z.number().int().positive(),
  mutationId: z.string().min(1).max(200),
})

export const statusChangeSchema = z.object({
  status: applicationStatusSchema,
  note: z.string().trim().max(5_000).optional(),
  expectedVersion: z.number().int().positive().optional(),
  mutationId: z.string().min(1).max(200),
})

export const interviewSchema = z.object({
  id: uuid.optional(),
  jobApplicationId: uuid,
  round: z.number().int().min(1).max(100),
  type: interviewTypeSchema,
  scheduledAt: nullableText,
  outcome: nullableText,
  notes: nullableText,
})

export const contactSchemaInput = z.object({
  id: uuid.optional(),
  jobApplicationId: uuid,
  name: z.string().trim().min(1).max(500),
  role: nullableText,
  email: nullableText,
  phone: nullableText,
  notes: nullableText,
})

export const companyInputSchema = z.object({
  name: z.string().trim().min(1).max(500),
  website: nullableText,
  careersUrl: nullableText,
  industry: nullableText,
  size: nullableText,
  notes: nullableText,
})

export const jobSkillSchema = skillInputSchema

const tailoredExperienceSchema = z.object({
  company: z.string().max(500),
  title: z.string().max(500),
  location: optionalText,
  startDate: optionalText,
  endDate: optionalText,
  current: z.boolean(),
  description: optionalText,
})
const tailoredEducationSchema = z.object({
  school: z.string().max(500),
  degree: optionalText,
  field: optionalText,
  location: optionalText,
  startDate: optionalText,
  endDate: optionalText,
  gpa: optionalText,
})
const tailoredSkillSchema = z.object({
  name: z.string().max(200),
  category: optionalText,
  level: skillLevelSchema.optional(),
})
const tailoredProjectSchema = z.object({
  name: z.string().max(500),
  description: optionalText,
  techStack: z.array(z.string().max(200)).max(200),
  link: optionalText,
})
const tailoredCertificationSchema = z.object({
  name: z.string().max(500),
  issuer: optionalText,
  issuedDate: optionalText,
  link: optionalText,
})
const tailoredLanguageSchema = z.object({
  name: z.string().max(200),
  proficiency: optionalText,
})

export const tailoredResumeDataSchema = z.object({
  headline: z.string().max(500),
  summary: z.string().max(50_000),
  contact: contactSchema,
  experience: z.array(tailoredExperienceSchema).max(500),
  education: z.array(tailoredEducationSchema).max(500),
  skills: z.array(tailoredSkillSchema).max(1000),
  projects: z.array(tailoredProjectSchema).max(500),
  certifications: z.array(tailoredCertificationSchema).max(500),
  languages: z.array(tailoredLanguageSchema).max(500),
  sectionOrder: z.array(sectionKeySchema).max(20),
  sectionVisibility: visibilitySchema,
  headerFields: headerFieldsSchema.optional(),
  removed: z
    .object({
      experience: z.array(tailoredExperienceSchema),
      education: z.array(tailoredEducationSchema),
      skills: z.array(tailoredSkillSchema),
      projects: z.array(tailoredProjectSchema),
      certifications: z.array(tailoredCertificationSchema),
      languages: z.array(tailoredLanguageSchema),
    })
    .optional(),
})

export const saveTailoredSchema = z.object({
  id: uuid.optional(),
  seriesId: uuid.optional(),
  jobApplicationId: uuid.optional(),
  expectedVersion: z.number().int().min(0).optional(),
  data: tailoredResumeDataSchema,
  fileName: z.string().trim().max(500).optional(),
  name: z.string().trim().max(500).optional(),
  mutationId: z.string().min(1).max(200),
})

export const jobListQuerySchema = z.object({
  status: applicationStatusSchema.optional(),
  search: z.string().trim().max(200).optional(),
})

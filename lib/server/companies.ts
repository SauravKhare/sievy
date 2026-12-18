import { and, eq } from 'drizzle-orm'
import type { z } from 'zod'

import { withUser, type AppTx } from '@/lib/db'
import { company } from '@/lib/db/schema'
import { normalizeName } from '@/lib/id'
import type { Company } from '@/lib/types'

import { conflict, notFound } from './errors'
import type { companyInputSchema } from './validation'

export type CompanyInput = z.infer<typeof companyInputSchema>

function mapCompany(row: typeof company.$inferSelect): Company {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    normalizedName: row.normalizedName,
    website: row.website ?? undefined,
    careersUrl: row.careersUrl ?? undefined,
    industry: row.industry ?? undefined,
    size: row.size ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function listCompanies(userId: string): Promise<Company[]> {
  return withUser(userId, async (tx) => {
    const rows = await tx
      .select()
      .from(company)
      .where(eq(company.userId, userId))
      .orderBy(company.name)
    return rows.map(mapCompany)
  })
}

export async function getCompany(userId: string, id: string): Promise<Company> {
  return withUser(userId, async (tx) => {
    const [row] = await tx
      .select()
      .from(company)
      .where(and(eq(company.id, id), eq(company.userId, userId)))
    if (!row) notFound('Company not found')
    return mapCompany(row)
  })
}

export async function ensureCompanyInTransaction(
  tx: AppTx,
  userId: string,
  name: string,
): Promise<typeof company.$inferSelect> {
  const normalized = normalizeName(name)
  const [existing] = await tx
    .select()
    .from(company)
    .where(
      and(eq(company.userId, userId), eq(company.normalizedName, normalized)),
    )
  if (existing) return existing

  const [created] = await tx
    .insert(company)
    .values({
      userId,
      name: name.trim(),
      normalizedName: normalized,
    })
    .onConflictDoNothing()
    .returning()
  if (created) return created

  const [raced] = await tx
    .select()
    .from(company)
    .where(
      and(eq(company.userId, userId), eq(company.normalizedName, normalized)),
    )
  if (!raced) throw new Error('Could not create company')
  return raced
}

export async function createCompany(
  userId: string,
  input: CompanyInput,
): Promise<Company> {
  return withUser(userId, async (tx) => {
    const normalized = normalizeName(input.name)
    const [existing] = await tx
      .select({ id: company.id })
      .from(company)
      .where(
        and(eq(company.userId, userId), eq(company.normalizedName, normalized)),
      )
    if (existing) conflict('A company with that name already exists')
    const [row] = await tx
      .insert(company)
      .values({
        userId,
        name: input.name,
        normalizedName: normalized,
        website: input.website ?? null,
        careersUrl: input.careersUrl ?? null,
        industry: input.industry ?? null,
        size: input.size ?? null,
        notes: input.notes ?? null,
      })
      .returning()
    return mapCompany(row)
  })
}

export async function updateCompany(
  userId: string,
  id: string,
  input: CompanyInput,
): Promise<Company> {
  return withUser(userId, async (tx) => {
    const normalized = normalizeName(input.name)
    const [duplicate] = await tx
      .select({ id: company.id })
      .from(company)
      .where(
        and(eq(company.userId, userId), eq(company.normalizedName, normalized)),
      )
    if (duplicate && duplicate.id !== id) {
      conflict('A company with that name already exists')
    }
    const [row] = await tx
      .update(company)
      .set({
        name: input.name,
        normalizedName: normalized,
        website: input.website ?? null,
        careersUrl: input.careersUrl ?? null,
        industry: input.industry ?? null,
        size: input.size ?? null,
        notes: input.notes ?? null,
        updatedAt: new Date(),
      })
      .where(and(eq(company.id, id), eq(company.userId, userId)))
      .returning()
    if (!row) notFound('Company not found')
    return mapCompany(row)
  })
}

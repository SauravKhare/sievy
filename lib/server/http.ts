import { NextResponse } from 'next/server'
import type { ZodType } from 'zod'

import { getServerSession } from '@/lib/auth/server'

import { AppError } from './errors'

export async function requireApiUser(): Promise<string> {
  const session = await getServerSession()
  if (!session?.user.id) {
    throw new AppError('unauthorized', 'Sign in to continue')
  }
  return session.user.id
}

export async function parseBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<T> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    throw new AppError('validation', 'Request body must be valid JSON')
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw new AppError(
      'validation',
      parsed.error.issues[0]?.message ?? 'Invalid request',
    )
  }
  return parsed.data
}

export async function apiResponse(
  work: () => Promise<Response>,
): Promise<Response> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.status },
      )
    }
    console.error('Unexpected API error')
    return NextResponse.json(
      { error: { code: 'internal', message: 'Something went wrong' } },
      { status: 500 },
    )
  }
}

export function jsonNoStore(body: unknown, init?: ResponseInit): Response {
  const response = NextResponse.json(body, init)
  response.headers.set('Cache-Control', 'no-store')
  return response
}

import { createJob, getJobsAndCompanies } from '@/lib/server/applications'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { createJobSchema } from '@/lib/server/validation'

export async function GET() {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    return jsonNoStore(await getJobsAndCompanies(userId))
  })
}

export async function POST(request: Request) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const body = await parseBody(request, createJobSchema)
    return jsonNoStore(await createJob(userId, body), { status: 201 })
  })
}

import {
  listStandaloneSeries,
  saveTailoredVersion,
} from '@/lib/server/tailored-resumes'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { saveTailoredSchema } from '@/lib/server/validation'

export async function GET() {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    return jsonNoStore(await listStandaloneSeries(userId))
  })
}

export async function POST(request: Request) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const body = await parseBody(request, saveTailoredSchema)
    return jsonNoStore(await saveTailoredVersion(userId, body), {
      status: 201,
    })
  })
}

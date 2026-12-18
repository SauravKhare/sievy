import { saveTailoredVersion } from '@/lib/server/tailored-resumes'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { saveTailoredSchema } from '@/lib/server/validation'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    const body = await parseBody(request, saveTailoredSchema)
    return jsonNoStore(
      await saveTailoredVersion(userId, { ...body, seriesId: id }),
      { status: 201 },
    )
  })
}

import { upsertInterview } from '@/lib/server/applications'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { interviewSchema } from '@/lib/server/validation'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    const body = await parseBody(request, interviewSchema)
    return jsonNoStore(
      await upsertInterview(userId, { ...body, jobApplicationId: id }),
    )
  })
}

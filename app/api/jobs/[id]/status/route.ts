import { changeJobStatus } from '@/lib/server/applications'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { statusChangeSchema } from '@/lib/server/validation'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    const body = await parseBody(request, statusChangeSchema)
    return jsonNoStore(await changeJobStatus(userId, id, body))
  })
}

import { upsertContact } from '@/lib/server/applications'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { contactSchemaInput } from '@/lib/server/validation'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    const body = await parseBody(request, contactSchemaInput)
    return jsonNoStore(
      await upsertContact(userId, { ...body, jobApplicationId: id }),
    )
  })
}

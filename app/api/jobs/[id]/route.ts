import { deleteJob, getJobDetail, updateJob } from '@/lib/server/applications'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { updateJobSchema } from '@/lib/server/validation'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    return jsonNoStore(await getJobDetail(userId, id))
  })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    const body = await parseBody(request, updateJobSchema)
    return jsonNoStore(await updateJob(userId, { ...body, id }))
  })
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    await deleteJob(userId, id)
    return jsonNoStore({ ok: true })
  })
}

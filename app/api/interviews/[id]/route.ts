import { removeInterview } from '@/lib/server/applications'
import { apiResponse, jsonNoStore, requireApiUser } from '@/lib/server/http'

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    await removeInterview(userId, id)
    return jsonNoStore({ ok: true })
  })
}

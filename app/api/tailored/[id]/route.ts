import { getSeriesDetail } from '@/lib/server/tailored-resumes'
import { apiResponse, jsonNoStore, requireApiUser } from '@/lib/server/http'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    return jsonNoStore(await getSeriesDetail(userId, id))
  })
}

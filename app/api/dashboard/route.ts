import { getDashboard } from '@/lib/server/applications'
import { apiResponse, jsonNoStore, requireApiUser } from '@/lib/server/http'

export async function GET() {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    return jsonNoStore(await getDashboard(userId))
  })
}

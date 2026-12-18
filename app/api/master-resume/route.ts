import { getMasterResume, saveMasterResume } from '@/lib/server/master-resume'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { saveMasterSchema } from '@/lib/server/validation'

export async function GET() {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    return jsonNoStore(await getMasterResume(userId))
  })
}

export async function PUT(request: Request) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const body = await parseBody(request, saveMasterSchema)
    return jsonNoStore(await saveMasterResume(userId, body))
  })
}

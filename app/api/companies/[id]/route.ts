import { getCompany, updateCompany } from '@/lib/server/companies'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { companyInputSchema } from '@/lib/server/validation'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    return jsonNoStore(await getCompany(userId, id))
  })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const { id } = await params
    const body = await parseBody(request, companyInputSchema)
    return jsonNoStore(await updateCompany(userId, id, body))
  })
}

import { createCompany, listCompanies } from '@/lib/server/companies'
import {
  apiResponse,
  jsonNoStore,
  parseBody,
  requireApiUser,
} from '@/lib/server/http'
import { companyInputSchema } from '@/lib/server/validation'

export async function GET() {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    return jsonNoStore(await listCompanies(userId))
  })
}

export async function POST(request: Request) {
  return apiResponse(async () => {
    const userId = await requireApiUser()
    const body = await parseBody(request, companyInputSchema)
    return jsonNoStore(await createCompany(userId, body), { status: 201 })
  })
}

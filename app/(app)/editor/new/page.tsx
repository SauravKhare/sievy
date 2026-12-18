import type { Metadata } from 'next'

import { EditorPage } from '@/components/editor/editor-page'
import { requireServerSession } from '@/lib/auth/server'
import { getMasterResume } from '@/lib/server/master-resume'

export const metadata: Metadata = {
  title: 'New resume — Sievy',
}

export default async function StandaloneEditorPage() {
  const session = await requireServerSession()
  const initialMaster = await getMasterResume(session.user.id)
  return <EditorPage initialMaster={initialMaster} />
}

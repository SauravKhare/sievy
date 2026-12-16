import type { Metadata } from 'next'

import { ResumeImport } from '@/components/resume/resume-import'

export const metadata: Metadata = {
  title: 'Import resume — seewe',
}

export default function ResumeImportPage() {
  return <ResumeImport />
}

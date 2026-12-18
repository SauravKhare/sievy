import type { Metadata } from 'next'

import { ResumeImport } from '@/components/resume/resume-import'

export const metadata: Metadata = {
  title: 'Import resume — Sievy',
}

export default function ResumeImportPage() {
  return <ResumeImport />
}

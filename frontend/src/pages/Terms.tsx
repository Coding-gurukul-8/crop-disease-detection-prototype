import LegalPage from '@/components/legal/LegalPage'
import { termsDoc } from '@/content/legalContent'

/** Public page (PublicLayout). PLACEHOLDER content: see content/legalContent.ts. */
export default function Terms() {
  return <LegalPage doc={termsDoc} />
}

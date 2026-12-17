import LegalPage from '@/components/legal/LegalPage'
import { privacyDoc } from '@/content/legalContent'

/** Public page (PublicLayout). PLACEHOLDER content: see content/legalContent.ts. */
export default function Privacy() {
  return <LegalPage doc={privacyDoc} />
}

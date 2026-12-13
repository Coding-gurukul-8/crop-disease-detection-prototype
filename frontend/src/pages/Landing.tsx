import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useMetaDescription } from '@/hooks/useMetaDescription'
import Footer from '@/components/Footer'
import CropMarquee from '@/components/landing/CropMarquee'
import FeatureGrid from '@/components/landing/FeatureGrid'
import FinalCta from '@/components/landing/FinalCta'
import Hero from '@/components/landing/Hero'
import HowItWorks from '@/components/landing/HowItWorks'
import LandingFaq from '@/components/landing/LandingFaq'
import LandingHeader from '@/components/landing/LandingHeader'
import StatsBand from '@/components/landing/StatsBand'
import TrustStrip from '@/components/landing/TrustStrip'

/** Public marketing page at "/" for logged-out visitors (App's LandingRoute sends logged-in users to /dashboard). */
export default function Landing() {
  useDocumentTitle('CropCare — Spot crop disease early. Protect your harvest.')
  useMetaDescription('CropCare helps farmers spot crop diseases early. Snap a leaf photo, get a likely diagnosis with a confidence score, and follow clear treatment steps.')

  return (
    <div className="flex flex-1 flex-col bg-surface">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:font-medium focus:text-ink focus:shadow-lift">
        Skip to content
      </a>
      <LandingHeader />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Hero />
        <TrustStrip />
        <HowItWorks />
        <FeatureGrid />
        <CropMarquee />
        <StatsBand />
        <LandingFaq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  )
}

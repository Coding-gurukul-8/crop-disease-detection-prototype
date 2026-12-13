import { motion } from 'framer-motion'
import LeafPattern from '@/components/brand/LeafPattern'
import ProductMock from '@/components/landing/ProductMock'
import TryDemoButton from '@/components/landing/TryDemoButton'
import Button from '@/components/ui/Button'
import { USE_MOCK } from '@/services/api'
import { fadeUp, staggerContainer, withDelay } from '@/utils/motion'

export default function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden bg-mesh">
      <LeafPattern />
      <div className="relative mx-auto grid max-w-page items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        <motion.div variants={staggerContainer(0.08)} initial="hidden" animate="visible" className="space-y-6 text-center lg:text-left">
          <motion.p variants={fadeUp} className="inline-flex rounded-pill border border-line bg-surface/80 px-3 py-1 text-sm font-medium text-primary-700 dark:text-primary-300">
            Crop disease detection
          </motion.p>
          <motion.h1 variants={fadeUp} className="text-4xl font-bold tracking-tight sm:text-5xl">
            Spot crop disease early. Protect your harvest.
          </motion.h1>
          <motion.p variants={fadeUp} className="mx-auto max-w-xl text-lg text-ink-muted lg:mx-0">
            Take a photo of a leaf and CropCare suggests what is wrong, how sure it is, and what to do next, in seconds.
          </motion.p>
          <motion.div variants={fadeUp} className="flex flex-col items-stretch justify-center gap-3 sm:flex-row lg:justify-start">
            <Button to="/signup" size="lg">
              Get started free
            </Button>
            {USE_MOCK ? (
              <TryDemoButton />
            ) : (
              <Button to="/login" size="lg" variant="secondary">
                Log in
              </Button>
            )}
          </motion.div>
        </motion.div>
        <motion.div variants={withDelay(fadeUp, 0.15)} initial="hidden" animate="visible">
          <ProductMock />
        </motion.div>
      </div>
    </section>
  )
}

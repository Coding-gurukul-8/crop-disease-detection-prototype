import { motion } from 'framer-motion'
import { useMemo, type ReactNode } from 'react'
import { fadeUp, withDelay } from '@/utils/motion'

interface RevealProps {
  children: ReactNode
  className?: string
  /** Seconds to wait once in view (use for staggering siblings). */
  delay?: number
}

export default function Reveal({ children, className, delay = 0 }: RevealProps) {
  const variants = useMemo(() => (delay ? withDelay(fadeUp, delay) : fadeUp), [delay])
  return (
    <motion.div className={className} variants={variants} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '0px 0px -40px 0px' }}>
      {children}
    </motion.div>
  )
}

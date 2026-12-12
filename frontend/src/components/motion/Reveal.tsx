import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { fadeUp } from '@/utils/motion'

export default function Reveal({ children }: { children: ReactNode }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}>
      {children}
    </motion.div>
  )
}

import { motion } from 'framer-motion'
import { Children, type ReactNode } from 'react'
import { fadeUp, staggerContainer } from '@/utils/motion'

export default function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={staggerContainer()} initial="hidden" animate="visible">
      {Children.map(children, (child) => (
        <motion.div variants={fadeUp}>{child}</motion.div>
      ))}
    </motion.div>
  )
}

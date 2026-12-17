import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useOutlet } from 'react-router-dom'
import { fadeUp } from '@/utils/motion'

export default function PageTransition() {
  const { pathname } = useLocation()
  // useOutlet captures the element, so the exiting page keeps its own content.
  const outlet = useOutlet()
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={pathname} variants={fadeUp} initial="hidden" animate="visible" exit="exit">
        {outlet}
      </motion.div>
    </AnimatePresence>
  )
}

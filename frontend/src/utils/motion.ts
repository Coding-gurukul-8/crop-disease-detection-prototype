import { useReducedMotion, type TargetAndTransition, type Transition, type Variants } from 'framer-motion'

// Reduced motion: <MotionConfig reducedMotion="user"> in App strips transforms, leaving opacity only.
const ease: Transition = { duration: 0.2, ease: 'easeOut' }
const preset = (from: { x?: number; y?: number; scale?: number }): Variants => ({
  hidden: { opacity: 0, ...from },
  visible: { opacity: 1, x: 0, y: 0, scale: 1, transition: ease },
  exit: { opacity: 0, ...from, transition: ease },
})

/** Same preset, but the entrance waits `delay` seconds (variant transitions override component props). */
export const withDelay = (variants: Variants, delay: number): Variants => ({
  ...variants,
  visible: { ...(variants.visible as TargetAndTransition), transition: { ...ease, delay } },
})

export const fadeIn = preset({})
export const fadeUp = preset({ y: 8 })
export const scaleIn = preset({ scale: 0.95 })
export const slideInRight = preset({ x: 24 })
export const staggerContainer = (stagger = 0.06): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger } },
})
export const springSoft: Transition = { type: 'spring', stiffness: 200, damping: 26 }
export const springSnappy: Transition = { type: 'spring', stiffness: 420, damping: 30 }
export const usePrefersReducedMotion = (): boolean => useReducedMotion() ?? false

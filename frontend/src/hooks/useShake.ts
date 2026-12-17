import { useAnimationControls } from 'framer-motion'
import { useCallback } from 'react'

/** Horizontal shake for a failed submit. Attach `controls` to a motion element; reduced motion strips the transform. */
export function useShake() {
  const controls = useAnimationControls()
  const shake = useCallback(() => {
    void controls.start({ x: [0, -8, 8, -6, 6, -3, 0], transition: { duration: 0.4 } })
  }, [controls])
  return { controls, shake }
}

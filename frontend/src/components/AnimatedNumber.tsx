import { useEffect, useRef, useState } from 'react'
import {
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'

interface AnimatedNumberProps {
  value: number
  className?: string
}

export default function AnimatedNumber({
  value,
  className = '',
}: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion()
  const started = useRef(false)
  const [displayValue, setDisplayValue] = useState(0)

  const motionValue = useMotionValue(0)
  const springValue = useSpring(motionValue, {
    stiffness: 100,
    damping: 20,
    mass: 0.8,
  })

  const roundedValue = useTransform(springValue, (latest) =>
    Math.round(latest),
  )

  useMotionValueEvent(roundedValue, 'change', (latest) => {
    setDisplayValue(latest)
  })

  useEffect(() => {
    if (started.current) return

    started.current = true

    if (reduceMotion) {
      setDisplayValue(value)
    } else {
      motionValue.set(value)
    }
  }, [motionValue, reduceMotion, value])

  return (
    <span className={className}>
      {new Intl.NumberFormat().format(displayValue)}
    </span>
  )
}
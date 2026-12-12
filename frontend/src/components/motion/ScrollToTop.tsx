import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollTo, which React would treat as cleanup.
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

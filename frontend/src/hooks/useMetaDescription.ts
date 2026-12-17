import { useEffect } from 'react'

/** Sets <meta name="description"> while mounted and restores the previous value on unmount. */
export function useMetaDescription(content: string): void {
  useEffect(() => {
    let tag = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')
    const created = !tag
    const previous = tag?.getAttribute('content') ?? null
    if (!tag) {
      tag = document.createElement('meta')
      tag.name = 'description'
      document.head.appendChild(tag)
    }
    tag.setAttribute('content', content)
    return () => {
      if (created) tag.remove()
      else if (previous !== null) tag.setAttribute('content', previous)
    }
  }, [content])
}

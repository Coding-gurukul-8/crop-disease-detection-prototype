import { useEffect } from 'react'

/** Sets document.title while mounted (null leaves it alone) and restores the previous one. */
export function useDocumentTitle(title: string | null): void {
  useEffect(() => {
    if (title === null) return
    const previous = document.title
    document.title = title
    return () => {
      document.title = previous
    }
  }, [title])
}

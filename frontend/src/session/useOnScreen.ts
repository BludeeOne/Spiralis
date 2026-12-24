/** useOnScreen.ts — says whether any part of an element is in sight, so what moves in it can rest */
import { useEffect, useState, type RefObject } from 'react'

export function useOnScreen(ref: RefObject<Element>) {
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])

  return seen
}

/** useDismiss.ts — closes a menu on Escape or a press anywhere outside it */
import { useEffect, type RefObject } from 'react'

/** Listens again after each render, so `onClose` never goes stale.
    `inside` is every part that belongs to the menu, its button too. */
export function useDismiss(open: boolean, onClose: () => void, ...inside: RefObject<HTMLElement | null>[]) {
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!inside.some((part) => part.current?.contains(e.target as Node))) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  })
}

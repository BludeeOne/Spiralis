/** useSaved.ts — an on/off choice the browser remembers for the next visit */
import { useState } from 'react'

export function useSaved(name: string) {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(name) === 'on'
    } catch {
      return false // the browser may not allow saving
    }
  })

  const save = (next: boolean) => {
    setOn(next)
    try {
      localStorage.setItem(name, next ? 'on' : 'off')
    } catch {
      // the choice still holds until the page closes
    }
  }

  return [on, save] as const
}

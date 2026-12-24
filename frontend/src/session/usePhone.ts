/** usePhone.ts — says whether the window is as narrow as a phone, where the Listen page is laid out differently */
import { useSyncExternalStore } from 'react'

const phone = matchMedia('(max-width: 700px)') // the same width as in listen-phone.css

const watch = (onChange: () => void) => {
  phone.addEventListener('change', onChange)
  return () => phone.removeEventListener('change', onChange)
}

export const usePhone = () => useSyncExternalStore(watch, () => phone.matches)

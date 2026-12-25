/** BookTabs.tsx — the tabs cut into the book's edge: a star for your key, and one for each note. The one you are reading sticks out */
import { useEffect, useState } from 'react'

import { KEY_CHAPTER, type Chapter } from '../../session/chordBook'
import { star } from '../listen/star'

export function BookTabs({ chapters }: { chapters: Chapter[] }) {
  const [reading, setReading] = useState(chapters[0].id)

  useEffect(() => {
    // the chapter that crosses a line a third of the way down the window
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.find(({ isIntersecting }) => isIntersecting)
      if (entry) setReading(entry.target.id)
    }, { rootMargin: '-33% 0px -67% 0px' })
    document.querySelectorAll('.book-chapter').forEach((chapter) => observer.observe(chapter))
    return () => observer.disconnect()
  }, [])

  return (
    <nav className="book-tabs" aria-label="Chapters">
      {chapters.map(({ id, title }) => (
        <a key={id} href={`#${id}`} aria-current={id === reading ? 'location' : undefined}>
          {id === KEY_CHAPTER ? <svg viewBox="-1 -1 2 2" role="img" aria-label={title}><path d={star(.2)} /></svg> : title}
        </a>
      ))}
    </nav>
  )
}

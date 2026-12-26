/** ChordBook.tsx — every chord and the ways to play it, on one long page. It follows the key, the instrument, the capo and the tuning of your song */
import { useCallback, useEffect, useMemo, useState } from 'react'

import { addTyped, getChordBook } from '../api'
import { useScaleExample } from '../audio/useScaleExample'
import { BookChord } from '../components/book/BookChord'
import { BookTabs } from '../components/book/BookTabs'
import { LibrarySwitch } from '../components/shared/LibrarySwitch'
import { PhoneTabs } from '../components/shared/PhoneTabs'
import { Settings } from '../components/shared/Settings'
import { chapters } from '../session/chordBook'
import { GUITARS } from '../session/guitars'
import { readDraft, type SongDraft } from '../session/songDraft'
import { TuningContext, TUNINGS } from '../session/tunings'
import { usePhone } from '../session/usePhone'
import { useSettings } from '../session/useSettings'
import type { BookEntry, KeyInfo } from '../types'
import './listen.css'
import './listen-phone.css'
import './chord-book.css'

/** The key of the song, picked or found from its chords. */
async function songKey(song: SongDraft | null): Promise<KeyInfo | null> {
  if (!song?.chords.length && !song?.picked_key) return null
  return (await addTyped('', song.chords, song.style, song.picked_key)).key
}

export default function ChordBook() {
  const [found, setFound] = useState<{ entries: BookEntry[]; key: KeyInfo | null } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const report = useCallback((err: unknown) => {
    setError(err instanceof TypeError || !(err instanceof Error) ? 'Can’t reach the backend. Check that it is running, then try again.' : err.message)
  }, [])
  const [settings, changeSetting] = useSettings(report)

  const [draft] = useState(readDraft)
  const piano = !usePhone() && draft?.guitar === 'piano' // the phone has no piano
  const guitar = !draft || draft.guitar === 'piano' ? 'acoustic' : draft.guitar
  const { frets, maxCapo } = GUITARS[guitar]
  const capo = draft && draft.guitar !== 'piano' ? Math.min(draft.capo, maxCapo) : 0
  const tuning = TUNINGS[draft?.tuning ?? 'standard']
  const book = useMemo(() => found ? chapters(found.entries, capo, frets, found.key) : [], [found, capo, frets])
  const { strum } = useScaleExample(piano ? 'piano' : guitar)

  useEffect(() => {
    let stale = false
    // together, so the key's chapter doesn't push the others down once you are reading
    Promise.all([getChordBook(tuning.name), songKey(draft)])
      .then(([entries, key]) => { if (!stale) setFound({ entries, key }) }, (err) => { if (!stale) report(err) })
    return () => { stale = true }
  }, [draft, tuning, report])

  // a link to a chapter arrives before the chapter does, and the chapter still moves while the fonts load
  useEffect(() => {
    const chapter = book.length && location.hash ? document.getElementById(location.hash.slice(1)) : null
    const show = () => chapter?.scrollIntoView({ behavior: 'instant' })
    show()
    document.fonts.ready.then(show)
  }, [book])

  const about = [!piano && tuning.name !== 'standard' && tuning.label, capo > 0 && `Capo ${capo}`].filter(Boolean).join(', ')

  return (
    <TuningContext.Provider value={tuning}>
      <main className={`listen book-page${piano ? ' piano-book' : ''}`}>
        <section className="theory-space">
          <div className="listen-inner">
            <div className="listen-tools"><Settings settings={settings} onChange={changeSetting} onError={report} /></div>
            <LibrarySwitch />
            <header className="book-header">
              <h1>Chord book</h1>
              {about && <p>{about}</p>}
            </header>

            {error && <p className="alert" role="alert">{error}</p>}
            {book.length > 0 && (
              <div className="book">
                <div className="book-paper">
                  {book.map(({ id, title, also, chords }) => (
                    <section key={id} id={id} className="book-chapter" aria-labelledby={`${id}-title`}>
                      <h2 id={`${id}-title`}>{title}{also && <small> or {also}</small>}</h2>
                      <ul>
                        {chords.map((chord) => <BookChord key={chord.name} chord={chord} piano={piano} capo={capo} leftHanded={settings.left_handed} onHear={strum} />)}
                      </ul>
                    </section>
                  ))}
                </div>
                <BookTabs chapters={book} />
              </div>
            )}
          </div>
        </section>
        <PhoneTabs current="library" shapes={settings.chord_shapes} />
      </main>
    </TuningContext.Provider>
  )
}

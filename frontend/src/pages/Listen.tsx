/**
 * Listen.tsx — layout + the analyze loop: mic chunk or typed chords -> api.ts -> panels
**/

import { useCallback, useRef, useState, useEffect } from 'react'

import { addTyped, analyze, getScale } from '../api'
import { useMic, type ChunkInfo } from '../audio/useMic'
import { useScaleExample } from '../audio/useScaleExample'
import { GUITARS } from '../session/guitars'
import { scaleName } from '../session/scalePick'
import { useSession } from '../session/useSession'
import type { PitchClass, ScaleResponse, Suggestion } from '../types'

import { ChordPanel } from '../components/listen/ChordPanel'
import { KeyPanel } from '../components/listen/KeyPanel'
import { ProgressionPanel } from '../components/listen/ProgressionsPanel'
import { ScalesPanel } from '../components/listen/ScalesPanel'
import { SuggestedPanel } from '../components/listen/SuggestedPanel'
import { Timeline } from '../components/listen/Timeline'
import { Tuner } from '../components/listen/Tuner'
import {Fretboard} from '../components/listen/Fretboard'


// this commit weak is for upstrokes, currently trying to focus on down strokes, will see if turning off upstrokes fucks anything
const COMMIT_WEAK = false

const describe = (err: unknown) =>
  err instanceof TypeError
    ? 'Can’t reach the backend. Start it with: uvicorn app.main:app --reload'
    : err instanceof Error ? err.message : String(err)

export default function Listen() {
  const {
    committed, heard, history, historyRef, selected, scalePick, showBorrowed, highlights, guitar, capo, leftHanded,
    setHeard, setSelected, setScalePick, setShowBorrowed, setHighlights, pickGuitar, setCapo, setLeftHanded, commit, reset,
  } = useSession()
  const [backendError, setBackendError] = useState<string | null>(null)
  const [scale, setScale] = useState<ScaleResponse | null>(null)
  const [keyPcs, setKeyPcs] = useState<PitchClass[]>([])
  const [pointedAt, setPointedAt] = useState<Suggestion | null>(null)

  const listenBusy = useRef(false)
  const strumBusy = useRef(false)
  const queuedStrum = useRef<Blob | null>(null)

  const report = (err: unknown) => setBackendError(describe(err))

  // Each new chord builds on the history before it, so strums and typed chords
  // take turns: the next one starts once the last has landed.
  const lastTurn = useRef<Promise<unknown>>(Promise.resolve())
  const takeTurn = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const turn = lastTurn.current.then(job)
    lastTurn.current = turn.catch(() => {}) // a failed turn doesn't hold up the next
    return turn
  }, [])

  const tonic = committed?.key?.tonic
  const mode = committed?.key?.mode

  useEffect(() => {
      // tonic 0 is C, so check for undefined instead of !tonic
      if (tonic === undefined || !mode) {
          setScale(null)
          return
      }

      // the picked scale, plus the key's own notes to tell which dots are borrowed
      let stale = false // a newer key or pick has replaced this request
      Promise.all([getScale(tonic, scaleName(scalePick, mode)), getScale(tonic, scaleName('full', mode))])
          .then(([picked, full]) => {
              if (stale) return
              setScale(picked)
              setKeyPcs(full.pcs)
              setBackendError(null)
          })
          .catch((err) => {
              if (stale) return
              setScale(null)
              report(err)
          })

      return () => { stale = true }
      }, [tonic, mode, scalePick])

  // listen chunks: dropped while one is in flight (the next is only 0.5 s away)
  const sendListen = useCallback(async (wav: Blob) => {
    if (listenBusy.current) return
    listenBusy.current = true

    try {
      setHeard(await analyze(wav, historyRef.current))
      setBackendError(null)
    } catch (err) {
      report(err)
    } finally {
      listenBusy.current = false
    }
  }, [historyRef, setHeard])

  // strum chunks: never dropped. If one
  // is queued and sent right after, so quick changes all make it in order
  const sendStrum = useCallback(async (wav: Blob) => {
    if (strumBusy.current) {
      queuedStrum.current = wav
      return
    }
    strumBusy.current = true

    let next: Blob | null = wav
    while (next) {
      const strum = next
      try {
        await takeTurn(async () => {
          const res = await analyze(strum, historyRef.current)
          setHeard(res)

          // a strum that didn't resolve to a chord leaves the last one on screen
          if (res.chord) commit(res)
        })
        setBackendError(null)
      } catch (err) {
        report(err)
      }

      next = queuedStrum.current
      queuedStrum.current = null
    }

    strumBusy.current = false
  }, [commit, historyRef, setHeard, takeTurn])

  // typed chords join the same history; the input shows its own errors
  const addChords = (text: string) => takeTurn(async () => {
    try {
      const res = await addTyped(text, historyRef.current)
      setSelected(null)
      setHeard(res)
      commit(res)
      setBackendError(null)
      return res.simplified
    } catch (err) {
      throw new Error(describe(err), { cause: err })
    }
  })

  const removeChord = (i: number) => {
    setSelected(null)
    takeTurn(async () => {
      // no new text: the key is worked out again from the chords that are left
      const res = await addTyped('', historyRef.current.filter((_, j) => j !== i))
      setHeard(res)
      commit(res)
      setBackendError(null)
    }).catch(report)
  }

  const onChunk = useCallback((wav: Blob, info: ChunkInfo) => {
    if (info.kind === 'strum' && (info.strong || COMMIT_WEAK)) sendStrum(wav)
    else sendListen(wav)
  }, [sendListen, sendStrum])

  const example = useScaleExample()
  const mic = useMic(onChunk, example.ringing) // or it would hear the example as your playing
  const pending = new Set((committed ?? heard)?.pending ?? [])

  // a new chord brings new suggestions, which ends the preview of an old one
  const suggestions = committed?.suggestions ?? []
  const preview = pointedAt && suggestions.includes(pointedAt) ? pointedAt : null


  return (
    <div className="app">
      <header className="top">
        <p className="status" aria-live="polite">
          {!mic.listening ? <><i className="dot" /> Not listening</>
            : example.ringing ? <><i className="dot" /> Mic paused for the example</>
            : <><i className="dot live" /> {mic.level.open ? 'Hearing sound' : 'Listening'}</>}
          {mic.listening && !example.ringing && (
            //input meter: -80…-20 dBFS. Gold once the noise gate opens, so you can tell
            //"mic hears nothing" apart from "mic hears it but no chord matched"
            <span className={`meter ${mic.level.open ? 'open' : ''}`} aria-hidden="true">
              <i style={{ width: `${Math.max(0, Math.min(100, ((mic.level.db + 80) / 60) * 100))}%` }} />
            </span>
          )}
        </p>
        <button className="ghost" onClick={reset} disabled={!history.length}>Clear session</button>
      </header>

      {(mic.error || backendError) && <p className="alert" role="alert">{mic.error ?? backendError}</p>}

      <main className="board">
        <KeyPanel keyInfo={committed?.key ?? null} pending={pending.has('estimate_key')} />
        {/* big name = last committed chord; small line under it = what's being heard right now */}
        <ChordPanel live={committed?.chord ?? null} notes={heard?.notes ?? []} listening={mic.listening}
          selected={selected !== null ? history[selected] ?? null : null} pending={pending.has('identify_chord')}
          preview={preview} capo={capo} frets={GUITARS[guitar].frets} leftHanded={leftHanded} onHear={example.strum} />
        <ProgressionPanel progression={committed?.progression ?? []} pending={pending.has('simple_numeral')} />
        <Tuner analyser={example.ringing ? null : mic.analyser} />
        <SuggestedPanel suggestions={suggestions} pending={pending.has('suggest_next')}
          onAdd={(name) => addChords(name).catch(report)} onPreview={setPointedAt} />
        {/* BPM now comes from strong-strum spacing in the browser; the backend's is always empty for short chunks */}
        <Timeline history={history} selected={selected} onSelect={setSelected}
          listening={mic.listening} onToggle={mic.listening ? mic.stop : mic.start} bpm={mic.bpm} onAdd={addChords} onRemove={removeChord} />
        <ScalesPanel scales={committed?.scales ?? []} pending={pending.has('fitting_scales')} />
        {committed?.key && (
          <Fretboard data={scale} keyInfo={committed.key} keyPcs={keyPcs} pick={scalePick} onPick={setScalePick}
            showBorrowed={showBorrowed} onShowBorrowed={setShowBorrowed}
            highlights={highlights} onHighlights={setHighlights}
            guitar={guitar} onGuitar={pickGuitar} capo={capo} onCapo={setCapo}
            leftHanded={leftHanded} onLeftHanded={setLeftHanded} example={example} />
        )}
      </main>
    </div>
  )
}

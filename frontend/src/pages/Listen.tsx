/**
 * Listen.tsx — layout + the analyze loop: mic chunk, keyboard or typed chords -> api.ts -> panels
**/

import { useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { addTyped, getScale, nameHeard } from '../api'
import type { Heard } from '../audio/chroma'
import type { Pressed } from '../audio/struckChord'
import { useKeyboard } from '../audio/useKeyboard'
import { useMic, type ChunkInfo } from '../audio/useMic'
import { usePicked } from '../audio/usePicked'
import { START_BPM } from '../audio/songBeat'
import { useScaleExample } from '../audio/useScaleExample'
import { useSongPlayer } from '../audio/useSongPlayer'
import { chordTones } from '../session/chordTones'
import { GUITARS, type GuitarName } from '../session/guitars'
import { scaleName } from '../session/scalePick'
import { rememberTour, tourSeen } from '../session/tour'
import { useDismiss } from '../session/useDismiss'
import { useNameFix } from '../session/useNameFix'
import { useOnScreen } from '../session/useOnScreen'
import { MAX_SONG_CHORDS } from '../session/songDraft'
import type { PickedKey } from '../session/keyPick'
import { swapChord } from '../session/swapChord'
import type { Style } from '../session/styles'
import { TuningContext } from '../session/tunings'
import { usePhone } from '../session/usePhone'
import { useSession, type ScaleView } from '../session/useSession'
import { useSettings } from '../session/useSettings'
import { useSong } from '../session/useSong'
import type { HistoryItem, PitchClass, ScaleResponse } from '../types'

import { AllShapes } from '../components/listen/AllShapes'
import { ChordFix } from '../components/listen/ChordFix'
import { ChordPanel } from '../components/listen/ChordPanel'
import { Constellation } from '../components/listen/Constellation'
import { GuitarPicker } from '../components/listen/GuitarPicker'
import { KeyPanel } from '../components/listen/KeyPanel'
import { KeySelects, type KeyChoice } from '../components/listen/KeySelects'
import { ListenButton } from '../components/listen/ListenButton'
import { Piano } from '../components/listen/Piano'
import { PhoneTabs } from '../components/shared/PhoneTabs'
import { phoneTab } from '../components/listen/phoneTab'
import { PlayButton } from '../components/listen/PlayButton'
import { Song } from '../components/listen/Song'
import { SongBar } from '../components/listen/SongBar'
import { StylePanel } from '../components/listen/StylePanel'
import { Tour } from '../components/listen/Tour'
import { TryNext } from '../components/listen/TryNext'
import { Tuner } from '../components/listen/Tuner'
import {Fretboard} from '../components/listen/Fretboard'
import { Settings } from '../components/shared/Settings'
import './listen.css'
import './listen-sky.css'
import './listen-phone.css'
import './listen-shapes.css'
import './listen-tour.css'


// this commit weak is for upstrokes, currently trying to focus on down strokes, will see if turning off upstrokes fucks anything
const COMMIT_WEAK = false

const describe = (err: unknown) =>
  err instanceof TypeError || err instanceof SyntaxError // no answer, or not one from the backend
    ? 'Can’t reach the backend. Start it with: uvicorn app.main:app --reload'
    : err instanceof Error ? err.message : String(err)

export default function Listen() {
  const {
    draft, committed, heard, history, historyRef, selected, views, instrument, capo: keptCapo, tuning, style, styleRef, pickedKey, pickedKeyRef, bpm,
    setHeard, setSelected, changeView, pickInstrument, setCapo, setTuning, pickStyle, pickKey, setBpm, commit, reset,
  } = useSession()
  const [backendError, setBackendError] = useState<string | null>(null)
  const [scale, setScale] = useState<ScaleResponse | null>(null)
  const [keyPcs, setKeyPcs] = useState<PitchClass[]>([])

  // the phone has no piano: a song saved with one opens there on the acoustic
  const phone = usePhone()
  const piano = instrument === 'piano' && !phone
  const guitar: GuitarName = instrument === 'piano' ? 'acoustic' : instrument
  const capo = piano ? 0 : Math.min(keptCapo, GUITARS[guitar].maxCapo)
  const { scalePick, showBorrowed, highlights } = views[piano ? 'piano' : 'guitar']
  const change = (view: Partial<ScaleView>) => changeView(piano ? 'piano' : 'guitar', view)

  const listenBusy = useRef(false)
  const strumBusy = useRef(false)
  const queuedStrum = useRef<Heard | Pressed | null>(null)

  const report = useCallback((err: unknown) => setBackendError(describe(err)), [])
  const [settings, changeSetting] = useSettings(report)
  const { simple_guitar: simpleGuitar, left_handed: leftHanded } = settings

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
      }, [tonic, mode, scalePick, report])

  // listen chunks: dropped while one is in flight (the next is only 0.5 s away)
  const sendListen = useCallback(async (notes: Heard | null) => {
    if (listenBusy.current) return
    listenBusy.current = true

    try {
      // only named, never added to the song, so the latest chords are enough
      setHeard(await nameHeard(notes, historyRef.current.slice(-32), styleRef.current, pickedKeyRef.current))
      setBackendError(null)
    } catch (err) {
      report(err)
    } finally {
      listenBusy.current = false
    }
  }, [historyRef, pickedKeyRef, report, setHeard, styleRef])

  // strum chunks: never dropped. If one
  // is queued and sent right after, so quick changes all make it in order
  const sendStrum = useCallback(async (notes: Heard | Pressed) => {
    if (strumBusy.current) {
      queuedStrum.current = notes
      return
    }
    strumBusy.current = true

    let next: Heard | Pressed | null = notes
    while (next) {
      const strum = next
      try {
        await takeTurn(async () => {
          const res = await nameHeard(strum, historyRef.current, styleRef.current, pickedKeyRef.current)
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
  }, [commit, historyRef, pickedKeyRef, report, setHeard, styleRef, takeTurn])

  // typed chords join the same history, or correct the one at `replace`; the input shows its own errors
  const addChords = (text: string, replace?: number) => takeTurn(async () => {
    try {
      const res = await addTyped(text, historyRef.current, styleRef.current, pickedKeyRef.current, replace)
      if (replace === undefined) setSelected(null)
      setHeard(res)
      commit(res)
      setBackendError(null)
      return res.simplified
    } catch (err) {
      throw new Error(describe(err), { cause: err })
    }
  })

  // from the sky or Try next, which have nowhere of their own to show an error
  const addChord = (name: string) => { addChords(name).catch(report) }

  // no new text: the key and Try next are worked out again from the chords that are left
  const rework = (edit: (chords: HistoryItem[]) => HistoryItem[]) => takeTurn(async () => {
    const res = await addTyped('', edit(historyRef.current), styleRef.current, pickedKeyRef.current)
    setHeard(res)
    commit(res)
    setBackendError(null)
  }).catch(report)

  // a song kept from before has its chords or a picked key, but not yet its key and Try next
  const reworked = useRef(false)
  useEffect(() => {
    if (!reworked.current && (history.length || pickedKey)) rework((chords) => chords)
    reworked.current = true
  })

  const song = useSong(draft, { chords: history, style, guitar: instrument, capo: keptCapo, tuning: tuning.name, picked_key: pickedKey, bpm }, committed?.key?.name ?? null)

  const clearSong = () => {
    reset()
    song.clear()
  }

  // for someone new: a browser that hasn't shown it, and no song on the page
  const [touring, setTouring] = useState(() => !tourSeen() && !history.length)
  const practice = useRef(true) // the tour's one star goes away again, a song that was there stays
  const navigate = useNavigate()
  const startTour = () => {
    practice.current = !history.length
    if (phone) navigate({ hash: 'chart' }, { replace: true })
    setTouring(true)
  }
  const endTour = () => {
    rememberTour()
    setTouring(false)
    if (practice.current && historyRef.current.length === 1) clearSong()
  }

  const swap = (i: number, guess: HistoryItem) => { rework((chords) => swapChord(chords, i, guess)) }

  const removeChord = (i: number) => {
    setSelected(null)
    rework((chords) => chords.filter((_, j) => j !== i))
  }

  const changeStyle = (next: Style | null) => {
    pickStyle(next)
    if (history.length) rework((chords) => chords)
  }

  // works without chords, too: the fretboard only needs a key
  const changeKey = (next: PickedKey | null) => {
    pickKey(next)
    rework((chords) => chords)
  }
  const keyChoice: KeyChoice = { found: committed?.key ?? null, picked: pickedKey, onPick: changeKey }

  const onChunk = useCallback((notes: Heard | null, info: ChunkInfo) => {
    if (notes && info.kind === 'strum' && (info.strong || COMMIT_WEAK)) sendStrum(notes)
    else sendListen(notes)
  }, [sendListen, sendStrum])

  const example = useScaleExample(piano ? 'piano' : guitar)
  const songPlayer = useSongPlayer({
    chords: history, instrument: piano ? 'piano' : guitar, tuning, capo, frets: GUITARS[guitar].frets, bpm: bpm ?? START_BPM,
  }, report)
  const [keysOn, setKeysOn] = useState(false)
  const keyboard = useKeyboard(piano, (notes) => { if (keysOn && !songPlayer.playing) sendStrum(notes) })
  const sounding = example.ringing || songPlayer.ringing || keyboard.ringing
  const mic = useMic(onChunk, sounding) // or it would hear the speakers as your playing

  // a connected keyboard says exactly what you play, so the piano listens to it and the mic stays off
  const byKeys = piano && keyboard.state === 'connected'
  const listening = byKeys ? keysOn : mic.listening
  const { listening: micOn, stop: stopMic } = mic
  useEffect(() => {
    if (!byKeys) setKeysOn(false)
    else if (micOn) {
      stopMic()
      setKeysOn(true)
    }
  }, [byKeys, micOn, stopMic])

  // the keys to play are the piano's, so it comes up
  const connectKeyboard = () => {
    keyboard.connect().then(() => {
      pickInstrument('piano')
      setBackendError(null)
    }, report)
  }

  const heardBpm = useRef<number | null>(null) // the mic forgets it when it stops
  heardBpm.current = mic.bpm ?? heardBpm.current
  const player = {
    ...songPlayer,
    play: () => {
      setBpm(bpm ?? heardBpm.current)
      example.stop()
      songPlayer.play()
    },
  }
  const startListening = () => {
    player.stop()
    if (byKeys) setKeysOn(true)
    else mic.start()
  }
  const stopListening = () => (byKeys ? setKeysOn(false) : stopMic())
  const pending = new Set((committed ?? heard)?.pending ?? [])

  const tab = phoneTab(useLocation().hash)
  const picked = usePicked(phone && tab === 'fretboard' && !sounding ? mic.analyser : null, mic.gate, tuning.strings, capo, GUITARS[guitar].frets)
  const guitarSpace = useRef<HTMLElement>(null)
  const guitarSeen = useOnScreen(guitarSpace)

  const suggestions = committed?.suggestions ?? []

  // stays up while the song is full: the next piece of sound clears backendError
  const full = history.length >= MAX_SONG_CHORDS ? 'This song is full, so new chords aren’t added. Save it, then clear it to start a new one.' : null
  const alert = mic.error ?? backendError ?? full

  const styleButton = useRef<HTMLButtonElement>(null)
  const stylePanel = useRef<HTMLDivElement>(null)
  const [stylesOpen, setStylesOpen] = useState(false)
  useDismiss(stylesOpen, () => {
    if (stylePanel.current?.contains(document.activeElement)) styleButton.current?.focus()
    setStylesOpen(false)
  }, stylePanel, styleButton)

  // on a phone it waits in the settings, so the star chart has the page to itself
  const songSoFar = (
    <Song history={history} keyInfo={committed?.key ?? null} progression={committed?.progression ?? []} name={committed?.progression_name ?? null}
      selected={selected} player={phone ? undefined : player} onSelect={setSelected} onAdd={addChords} onSwap={swap} onReplace={(i, text) => addChords(text, i)} onRemove={removeChord} onClear={clearSong}
      title={song.title} onTitle={song.setTitle} saved={song.isSaved} onSave={() => { song.save().then(() => setBackendError(null), report) }} />
  )

  const shown = player.at ?? selected // the theory follows the song while it plays
  const shownChord = shown !== null ? history[shown] ?? null : null
  // on a phone the song is a tap away, so the chord on screen is fixed right there. Not while the song plays, when it keeps changing
  const nameFix = useNameFix(history.length, selected, setSelected)
  const fix = phone && history.length > 0 && player.at === null ? nameFix : undefined
  const shapes = settings.chord_shapes && !touring // the tour is about the stars
  const fingered = shapes && !piano ? shownChord ?? committed?.chord : null

  // so you can see which notes land on the chord you are playing over
  const playedChord = player.at === null ? undefined : history[player.at]
  const tones = useMemo(() => playedChord && chordTones(playedChord), [playedChord])

  const guitarPicker = <GuitarPicker instrument={piano ? 'piano' : guitar} onInstrument={pickInstrument} />

  return (
    <TuningContext.Provider value={tuning}>
      <main className="listen" data-tab={tab}>
        <section className="theory-space" aria-label="Theory">
          <div className="listen-inner">
            {/* BPM comes from strong-strum spacing in the browser; the backend's is always empty for short chunks */}
            <div className="listen-tools">
              <ListenButton listening={listening} byKeys={byKeys} paused={byKeys ? player.playing : sounding} level={mic.level} bpm={mic.bpm}
                onToggle={listening ? stopListening : startListening} />
              {phone && history.length > 0 && <PlayButton player={player} />}
              <Settings settings={settings} onChange={changeSetting} onError={report} onTour={startTour}
                keyboard={phone ? undefined : { state: keyboard.state, onConnect: connectKeyboard }}>{phone && songSoFar}</Settings>
            </div>

            {alert && <p className="alert" role="alert">{alert}</p>}

            <div className={shapes ? 'board shapes' : 'board'}>
              {!shapes && <Constellation keyInfo={committed?.key ?? null} song={history} selected={shown} suggestions={suggestions} onAdd={addChord} />}
              <div className="now-playing">
                <KeyPanel {...keyChoice} />
                {/* big name = last committed chord; the notes beside it = its fingering's, or on the piano what's being heard right now */}
                {fingered ? (
                  <AllShapes key={`${fingered.root}${fingered.suffix} ${capo} ${tuning.name}`} chord={fingered} keyInfo={committed?.key ?? null}
                    capo={capo} frets={GUITARS[guitar].frets} leftHanded={leftHanded} fix={fix} onHear={example.strum} />
                ) : (
                  <ChordPanel live={committed?.chord ?? null} notes={heard?.notes ?? []} keyInfo={committed?.key ?? null} listening={listening}
                    selected={shownChord} stars={!shapes} pending={pending.has('identify_chord')}
                    piano={piano} capo={capo} frets={GUITARS[guitar].frets} leftHanded={leftHanded} fix={fix} onHear={example.strum} />
                )}
                {!piano && <Tuner gate={mic.gate} analyser={sounding ? null : mic.analyser} leftHanded={leftHanded} onTuning={setTuning} />}
                {!phone && songSoFar}
              </div>
              <TryNext each={shapes ? 2 : undefined} suggestions={suggestions} keyInfo={committed?.key ?? null} style={style}
                styleButton={styleButton} stylesOpen={stylesOpen} onStyles={() => setStylesOpen(!stylesOpen)} onAdd={addChord}
                piano={piano} capo={capo} frets={GUITARS[guitar].frets} leftHanded={leftHanded} onHear={example.strum} />
            </div>
          </div>
        </section>

        {/* out here, because the theory space would cut it off where the guitar begins */}
        {stylesOpen && (
          <div className="listen-inner style-panel-anchor">
            <StylePanel panel={stylePanel} style={style} onStyle={changeStyle} keyInfo={committed?.key ?? null}
              piano={piano} capo={capo} frets={GUITARS[guitar].frets} example={example} />
          </div>
        )}

        <section ref={guitarSpace} className={`guitar-space ${piano ? 'piano-space' : guitar}${simpleGuitar ? ' simple' : ''}${guitarSeen ? '' : ' still'}`} aria-label={piano ? 'Piano' : 'Guitar'}>
          <img className="torn-edge" src="/listen/torn-edge.webp" alt="" />
          <div className="listen-inner">
            {piano ? (
              <Piano scale={scale} keyChoice={keyChoice} keyPcs={keyPcs} pick={scalePick} onPick={(pick) => change({ scalePick: pick })}
                showBorrowed={showBorrowed} onShowBorrowed={(show) => change({ showBorrowed: show })}
                highlights={highlights} onHighlights={(names) => change({ highlights: names })} tones={tones} example={example} played={keyboard.down} simple={simpleGuitar} />
            ) : committed?.key ? (
              <Fretboard data={scale} keyChoice={keyChoice} keyMode={committed.key.mode} keyPcs={keyPcs} pick={scalePick} onPick={(pick) => change({ scalePick: pick })}
                showBorrowed={showBorrowed} onShowBorrowed={(show) => change({ showBorrowed: show })}
                highlights={highlights} onHighlights={(names) => change({ highlights: names })} tones={tones}
                guitar={guitar} capo={capo} onCapo={setCapo} leftHanded={leftHanded} simple={simpleGuitar} example={example} picked={picked}>
                {phone && guitarPicker}
              </Fretboard>
            ) : (
              <div className="caption-box">
                <h2>Fretboard</h2>
                <KeySelects {...keyChoice} />
                <p>or play a few chords</p>
              </div>
            )}
            {/* on a phone it moves into the fretboard's own controls, once those are there */}
            {!(phone && committed?.key) && guitarPicker}
          </div>
        </section>

        {fix?.open && selected !== null && (
          <ChordFix opener={fix.button} chord={history[selected]} keyInfo={committed?.key ?? null} onClose={nameFix.close}
            onSwap={(guess) => swap(selected, guess)} onReplace={(text) => addChords(text, selected)} onRemove={() => removeChord(selected)} />
        )}

        {player.playing && <SongBar chords={history} keyInfo={committed?.key ?? null} player={player} bpm={bpm ?? START_BPM} onBpm={setBpm} />}
        <PhoneTabs current={tab} shapes={shapes} />
        {touring && <Tour stuck={backendError !== null} keyInfo={history.length ? committed?.key ?? null : null} piano={piano} tab={tab}
          settings={settings} onSetting={changeSetting} listening={listening} onEnd={endTour} />}
      </main>
    </TuningContext.Provider>
  )
}

"""
analyze.py — takes the detection results and runs them through the pipeline

This file is basically the middle step of the whole process. It takes one
~2 second WAV chunk, sends it through the audio detection code, and then
passes those results to the music theory side of the program.

The basic flow is:

    WAV bytes
      
    audio.detection
      
    pitch classes, chroma, BPM, peak_hz
      
    theory_bridge
      
    chord, key, scales, suggestions
      
    AnalyzeResponse (schemas.py)


1. AUDIO DETECTION

The WAV chunk is first sent to `audio.detection`, which handles all of the
actual audio processing.

This gives us things like the detected pitch classes, the chroma vector,
the BPM, and the strongest frequency (`peak_hz`).


2. THEORY BRIDGE

Once we have the raw detection results, they are passed to `theory_bridge`.

This is where the program starts interpreting the notes as music. It uses
the detected pitch classes to figure out the most likely chord, key, scales,
and other suggestions.


3. RESPONSE

The final results are put into an `AnalyzeResponse`, which follows the
schemas defined in `schemas.py`.

The important thing about this file is that it connects the audio detection
side to the music theory side without doing all of that work itself.


HEARD NOTES

`/api/heard` takes the notes the browser found (frontend/src/audio/chroma.ts)
instead of audio, so it skips step 1. The Listen page uses this one.


TYPED CHORDS

`/api/chords` takes chords as text instead of audio. They skip step 1 and go
through the same step 2 and 3, so typed and heard chords always agree.


ERROR HANDLING

If Essentia can't decode or process the audio, the error is caught and
returned as a 400 response with a readable `detail` message.

This keeps one bad audio chunk from crashing the entire server

"""
import json
import tempfile

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app import theory_bridge
from theory import chords, scales
from app.schemas import HeardNotes, TypedChords
from theory.styles import STYLES
from theory.typed import read_chords

router = APIRouter(prefix="/api")

BRIDGE = [
    "identify_chord",
    "identify_chord_chroma",
    "estimate_key",
    "roman_numeral",
    "simple_numeral",
    "progression_name",
    "suggest_next",
    "fitting_scales",
    "spell",
    "respell",
]

SHARPS = [
    "C", "C#", "D", "D#", "E", "F",
    "F#", "G", "G#", "A", "A#", "B",
]

MAX_HISTORY = 32


def _call(name: str, pending: list[str], *args):
    """Call a theory bridge function and record missing or broken theory functions"""
    fn = getattr(theory_bridge, name, None)

    if fn is None:
        return None

    try:
        return fn(*args)
    except NotImplementedError:
        if name not in pending:
            pending.append(name)
        return None


def _parse_history(raw: str) -> list[dict]:
    try:
        hist = json.loads(raw)
    except json.JSONDecodeError as e:
        raise HTTPException(400, "history must be JSON") from e

    if not isinstance(hist, list) or not all(
        isinstance(h, dict)
        and isinstance(h.get("name"), str)
        and isinstance(h.get("pcs"), list)
        for h in hist
    ):
        raise HTTPException(400, "history must be a list of {name, pcs}")

    return hist[-MAX_HISTORY:]


def _check_style(style: str | None) -> None:
    if style is not None and style not in STYLES:
        raise HTTPException(422, f"Invalid style: {style}")


def _key_response(key):
    """Frontend key format. The bridge already spells name and relative"""
    if not key:
        return None
    

    return {"name": key["name"], "relative": key["relative"], "tonic": key["tonic"], "mode": key["mode"]}


def _scale_names(scales):
    """Keep the frontend scales as a list of strings"""
    return [
        scale["name"] if isinstance(scale, dict) else scale
        for scale in scales
    ]


@router.post("/analyze")
def analyze(audio: UploadFile = File(...), history: str = Form("[]"), style: str | None = Form(None)):
    # here and not at the top, so everything else in this file works without the audio packages
    import numpy as np
    from app.audio.detection import active_pitch_classes, extract_features

    _check_style(style)
    hist = _parse_history(history)

    data = audio.file.read()

    if not data:
        raise HTTPException(400, "Empty audio")

    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        #monoLoader needs a real path
        tmp.write(data)
        tmp.flush()

        try:
            feats = extract_features(tmp.name)
        except RuntimeError as e:
            raise HTTPException(400, f"Could not decode audio: {e}") from e

    # one pitch-class set for the whole chunk
    # average the chroma of frames where the detector found active pitch classes
    sounding = [
    frame for frame in feats["frames"]
    if frame["pitch_classes"]
    ]

    chroma = (
    np.mean([frame["chroma"] for frame in sounding], axis=0)
    if sounding
    else None
    )

    pcs = active_pitch_classes(chroma) if chroma is not None else []

    basses = [frame["bass"] for frame in sounding if frame.get("bass") is not None]
    bass = max(set(basses), key=basses.count) if basses else None

    return _name_heard(chroma, pcs, bass, hist, feats["bpm"] or None, style)


@router.post("/heard")
def heard(body: HeardNotes):
    """name the chord from notes the browser already found in the sound"""
    _check_style(body.style)

    hist = [h.model_dump() for h in body.history][-MAX_HISTORY:]
    return _name_heard(body.chroma, body.pcs, body.bass, hist, None, body.style)


@router.post("/chords")
def typed_chords(body: TypedChords):
    """add typed chords to the history. Empty text just works the history out again"""
    _check_style(body.style)

    try:
        typed = read_chords(body.text)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e

    hist = [h.model_dump() for h in body.history]
    hist += [{k: c[k] for k in ("name", "pcs", "root", "suffix")} for c in typed]
    hist = hist[-MAX_HISTORY:]

    # the last chord counts as the one sounding, with its notes from the root up
    chord = dict(hist[-1]) if hist else None
    pcs = sorted(chord["pcs"], key=lambda p: (p - chord["root"]) % 12) if chord else []

    return {
        **_response(hist, chord, pcs, None, [], body.style),
        "simplified": [{"typed": c["typed"], "name": c["name"]} for c in typed if c["simplified"]],
    }


def _name_heard(chroma, pcs, bass, hist, bpm, style):
    """Name the chord, add it to the history if it is a new one, and answer"""
    pending = [
        name for name in BRIDGE
        if not hasattr(theory_bridge, name)
    ]

    chord = None

    if chroma is not None:
        found = _call("identify_chord_chroma", pending, chroma, bass)

        if found:
            chord = {
                "name": found["name"],
                "root": found["root"],
                "suffix": found.get("suffix", ""),
                "pcs": found["pcs"],
            }

            last = hist[-1] if hist else None
            same = last is not None and (
                (last.get("root"), last.get("suffix", "")) == (chord["root"], chord["suffix"])
                if "root" in last
                else last["name"] == chord["name"]
            )

            if not same:
                hist = [
                    *hist,
                    {
                        "name": chord["name"],
                        "pcs": chord["pcs"],
                        "root": chord["root"],
                        "suffix": chord.get("suffix", ""),
                    },
                ][-MAX_HISTORY:]

    return _response(hist, chord, pcs, bpm, pending, style)


def _response(hist, chord, pcs, bpm, pending, style):
    """The theory side of the response: everything that follows from the chords so far"""
    key = (
        _call(
            "estimate_key",
            pending,
            [h["pcs"] for h in hist],
        )
        if hist
        else None
    )

    if key:
        respelled = _call("respell", pending, hist, key) or hist

        for old, new in zip(hist, respelled):
            old.update(new)

        if chord:
            current = _call("respell", pending, [chord], key)
            if current:
                chord["name"] = current[0]["name"]

    progression = [
        {
            "name": h["name"],
            "numeral": (
                _call("roman_numeral", pending, h, key)
                if key
                else None
            ),
            "simple": (
                _call("simple_numeral", pending, h, key)
                if key
                else None
            ),
        }
        for h in hist
    ]

    suggestions = (
        _call("suggest_next", pending, chord, key, hist, style) or []
    ) if chord and key else []

    progression_name = _call("progression_name", pending, hist, key) if key else None

    scales = (
        _call("fitting_scales", pending, key) or []
    ) if key else []

    notes = (
        _call("spell", pending, pcs, key, chord)
        if pcs
        else None
    ) or [SHARPS[p] for p in pcs]

    return {
        "notes": notes,
        "pcs": pcs,
        "chord": chord,
        "key": _key_response(key),
        "history": hist,
        "progression": progression,
        "progression_name": progression_name,
        "suggestions": suggestions,
        "scales": _scale_names(scales),
        "bpm": bpm,
        "pending": pending,
    }

@router.get("/scale")
def scale(root: int, mode: str):
    """return the scale notes for a given root and mode"""
    if mode not in scales.SCALE_INTERVALS and mode not in scales.PENTATONIC:
        raise HTTPException(422, f"Invalid mode: {mode}")
    
    pcs = scales.get_scale(root, mode) #pitch classes
    strings = theory_bridge.scale_positions(root, mode)
    
    return {"root": root, "mode": mode, "pcs": pcs, "strings": strings}


@router.get("/fingerings")
def chord_fingerings(root: int, suffix: str = ""):
    """return ways to finger a chord. With a capo on, ask for the root moved down by its fret"""
    if suffix not in chords.CHORD_TYPES:
        raise HTTPException(422, f"Invalid chord type: {suffix}")

    return {"root": root % 12, "suffix": suffix, "shapes": theory_bridge.chord_shapes(root, suffix)}


@router.get("/keyboards")
def chord_keyboards(root: int, suffix: str = ""):
    """return ways to play a chord on the piano"""
    if suffix not in chords.CHORD_TYPES:
        raise HTTPException(422, f"Invalid chord type: {suffix}")

    return {"root": root % 12, "suffix": suffix, "shapes": theory_bridge.chord_keys(root, suffix)}


@router.get("/progressions")
def style_progressions(style: str, tonic: int, mode: str):
    """return the progressions of a style, as chords in a key"""
    _check_style(style)

    if mode not in ("major", "minor"):
        raise HTTPException(422, f"Invalid mode: {mode}")

    return {"progressions": theory_bridge.style_progressions(style, tonic, mode)}

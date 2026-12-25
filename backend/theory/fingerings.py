"""
fingerings.py — from pitch classes to the fretboard.

THE NECK IS ARITHMETIC
  Standard tuning, low to high:  E  A  D  G  B  E   ->  {4, 9, 2, 7, 11, 4}
  Each fret raises a string one semitone, so the fret that gives pitch class
  p on a string tuned to s is

                    fret = (p − s) mod 12        (+ 12 for the next octave)

  Every chord tone therefore appears on every string  the question is which
  combination a human hand can actually play

CHORD SHAPES
  The usual shapes guitarists play, picked by hand. There are two kinds:
    - open shapes, which only work for one root
    - movable shapes, which slide up the neck to reach any root
  Every shape needs four fingers or fewer and never skips a string in the
  middle, so it can be strummed.
  The ways to play a chord should sound different from each other: a full shape
  further up the neck, a light one on the top strings and one with the third as
  its lowest note, such as C/E. Some chords don't have all of them, because
  their notes from the third up are really another chord: Dm7/F is F6.
  tests/theory/test_fingerings.py checks all of them.

OTHER TUNINGS
  With every string tuned down by the same amount, the hand plays the shapes of
  a chord that much higher. When only some strings move, as in drop D, each shape
  is refitted: the frets on those strings move the other way, and a low string
  that the hand can't reach any more is left out.

In this file
  - fret positions for a pitch class on each string
  - chord shapes with their fingers, in every tuning
  - scale positions on the neck
"""
from .chords import CHORD_TYPES, build
from .notes import pitch_of

STANDARD_TUNING = [4, 9, 2, 7, 11, 4]
STRING_HEIGHTS = [0, 5, 10, 15, 19, 24]  #semitones above the low E string

#tuning -> how far each string is turned from standard, in semitones
TUNINGS = {
    "standard": [0, 0, 0, 0, 0, 0],
    "half_down": [-1, -1, -1, -1, -1, -1],
    "whole_down": [-2, -2, -2, -2, -2, -2],
    "drop_d": [-2, 0, 0, 0, 0, 0],
}

#Shapes are written low E string to high E: the frets, then the finger on each string.
#x is a string that isn't played, 0 is open. Fingers go from 1 (index) to 4 (pinky),
#and the same finger on several strings is a barre.

#chord type -> root -> its own shape, always the first one to show
OPEN_SHAPES = {
    "": {
        "C": "x32010 x32010", "D": "xx0232 xx0132", "E": "022100 023100",
        "G": "320003 210003", "A": "x02220 x01230",
    },
    "m": {
        "D": "xx0231 xx0231", "E": "022000 023000", "A": "x02210 x02310",
    },
    "dim": {
        "D": "xx0131 xx0132", "E": "0120xx 0120xx", "A": "x0121x x0132x",
    },
    "aug": {
        "C": "x32110 x32110", "D": "xx0332 xx0231", "E": "032110 032110",
        "G": "321003 321004", "A": "x03221 x04231", "Bb": "x10332 x10342",
        "B": "x21003 x21003",
    },
    "sus2": {
        "C": "x30033 x10034", "D": "xx0230 xx0130", "E": "024400 013400",
        "F": "xx3011 xx3011", "G": "300033 200034", "A": "x02200 x01200",
    },
    "sus4": {
        "C": "x33011 x34011", "D": "xx0233 xx0134", "E": "022200 023400",
        "G": "330013 230014", "A": "x02230 x01230",
    },
    "6": {
        "D": "xx0202 xx0102", "E": "022120 023140", "G": "320000 210000",
        "A": "x02222 x01111",
    },
    "m6": {
        "D": "xx0201 xx0201", "E": "022020 012030", "A": "x02212 x02314",
        "Bb": "x13023 x13024", "B": "x20102 x20103",
    },
    "7": {
        "C": "x32310 x32410", "D": "xx0212 xx0213", "E": "020100 020100",
        "G": "320001 320001", "A": "x02020 x02030", "B": "x21202 x21304",
    },
    "maj7": {
        "C": "x32000 x32000", "D": "xx0222 xx0111", "E": "021100 031200",
        "F": "xx3210 xx3210", "G": "320002 320001", "A": "x02120 x02130",
    },
    "m7": {
        "D": "xx0211 xx0211", "E": "020000 020000", "A": "x02010 x02010",
    },
    "m7b5": {
        "D": "xx0111 xx0111", "E": "010030 010040", "A": "x0101x x0102x",
    },
    "dim7": {
        "D": "xx0101 xx0102", "E": "012020 012030", "A": "x01212 x01324",
        "Bb": "x1202x x1203x",
    },
    "7sus4": {
        "D": "xx0213 xx0213", "E": "020200 020300", "G": "330011 340011",
        "A": "x02030 x02030",
    },
    "add9": {
        "C": "x32030 x21030", "D": "x54230 x43120", "E": "022102 023104",
        "G": "320203 310204", "A": "x02420 x01420", "Bb": "6535xx 4213xx",
        "B": "x21422 x21433",
    },
}

#chord type -> shapes for any root, written as low on the neck as they go
MOVABLE_SHAPES = {
    "": ["133211 134211", "x13331 x12341", "xx1343 xx1243", "x43121 x43121"],
    "m": ["133111 134111", "x13321 x13421", "xx1342 xx1342", "x4212x x4213x"],
    "dim": ["1231xx 1231xx", "x1232x x1243x", "xx1242 xx1243"],
    "aug": ["x3211x x3211x", "xx3221 xx4231", "4321xx 4321xx"],
    "sus2": ["x13311 x13411", "xx4122 xx4123", "xx1341 xx1341", "4111xx 4111xx"],
    "sus4": ["133311 123411", "x13341 x12341", "xx1344 xx1234"],
    "6": ["x13333 x13333", "xx1313 xx1314", "431111 431111"],
    "m6": ["133131 123141", "x31213 x31214", "xx1312 xx1312"],
    "7": ["131211 131211", "x13131 x13141", "xx1323 xx1324", "x3231x x3241x"],
    "maj7": ["x13231 x13241", "xx1333 xx1333", "xx4321 xx4321", "x43111 x43111"],
    "m7": ["131111 131111", "x13121 x13121", "xx1322 xx1322"],
    "m7b5": ["x1212x x1324x", "xx1222 xx1234", "1211xx 1211xx"],
    "dim7": ["x2313x x2314x", "xx1212 xx1324", "123131 123141"],
    "7sus4": ["131311 131411", "x13141 x13141", "xx1324 xx1324"],
    "add9": ["x43141 x32141", "xx3213 xx3214", "4313xx 4213xx"],
}

#chord type -> semitones from the root to the lowest note -> a movable shape on the top
#strings only: three for a chord of three notes, four for a chord of four. Augmented and
#diminished 7th chords are evenly spaced, so one shape keeps working further up the neck.
LIGHT_SHAPES = {
    "": {0: "xxx331 xxx231", 4: "xxx211 xxx211", 7: "xxx121 xxx132"},
    "m": {0: "xxx321 xxx321", 3: "xxx111 xxx111", 7: "xxx231 xxx231"},
    "dim": {0: "xxx431 xxx431", 3: "xxx212 xxx213"},
    "aug": {0: "xxx221 xxx231", 4: "xxx221 xxx231", 8: "xxx221 xxx231"},
    "sus2": {0: "xxx311 xxx311", 2: "xxx122 xxx123"},
    "sus4": {0: "xxx341 xxx341", 7: "xxx122 xxx123"},
    "6": {4: "xx2213 xx2314", 7: "xx1111 xx1111"},
    "m6": {3: "xx1213 xx1213", 7: "xx2212 xx2314"},
    "7": {4: "xx2313 xx2314", 7: "xx1112 xx1112", 10: "xx1211 xx1211"},
    "maj7": {4: "xx2413 xx2413", 7: "xx1113 xx1113", 11: "xx2211 xx2311"},
    "m7": {7: "xx2213 xx2314", 10: "xx1111 xx1111"},
    "m7b5": {6: "xx1213 xx1213", 10: "xx2212 xx2314"},
    "dim7": {3: "xx1212 xx1324", 6: "xx1212 xx1324"},
    "7sus4": {5: "xx3313 xx2314", 7: "xx1122 xx1123", 10: "xx1311 xx1311"},
    "add9": {2: "xx1121 xx1121", 4: "xx1422 xx1423", 7: "xx1314 xx1314"},
}

#The third is the lowest note, so C is played as C/E. First the shapes that only work
#for one root, then the movable ones.
THIRD_IN_BASS_OPEN = {
    "": {
        "C": "032010 032010", "D": "200232 100243", "E": "422100 423100",
        "F": "x03211 x03211", "G": "x20033 x10034", "A": "x42220 x41230",
    },
    "m": {"E": "322000 312000", "A": "x32210 x42310"},
    "7": {
        "C": "032310 032410", "D": "200212 200314", "E": "420100 420100",
        "F": "x01211 x01211", "G": "x20001 x20001", "B": "xx1202 xx1203",
    },
    "maj7": {
        "C": "032000 032000", "D": "200222 100234", "E": "421100 431200",
        "F": "x03210 x03210", "G": "x20002 x10002",
    },
    "add9": {"C": "032030 021030", "G": "x20203 x10203"},
}
THIRD_IN_BASS = {
    "": ["x3111x x3111x", "xx3121 xx3121"],
    "m": ["x3221x x4231x", "xx3231 xx3241"],
    "dim": ["x3121x x3121x"],
    "7": ["x31112 x31112", "xx2313 xx2314"],
    "maj7": ["x31113 x31114", "xx2413 xx2413"],
    "add9": ["x31314 x21314", "xx1422 xx1423"],
}

HIGHEST_FRET = 12
LONGEST_STRETCH = 3  #frets between the first and the last finger
MOST_SHAPES = 4
ENOUGH_SHAPES = 3
CLEARLY_HIGHER = 3  #semitones between two notes before the shapes sound different


def _read_shape(text):
    """split "x32010 x32010" into its frets and its fingers"""
    frets, fingers = text.split()

    return {
        "frets": [None if f == "x" else int(f) for f in frets],
        "fingers": [int(f) if f in "1234" else 0 for f in fingers],
    }


def _lowest(shape):
    """the fret closest to the nut that the shape uses"""
    return min(f for f in shape["frets"] if f is not None)


def _highest(shape):
    """the last fret that the shape uses"""
    return max(f for f in shape["frets"] if f is not None)


def _slide_to(shape, lowest):
    """move a shape up the neck until its lowest note is the one asked for"""
    frets = shape["frets"]
    string = next(i for i, f in enumerate(frets) if f is not None)
    up = (lowest - STANDARD_TUNING[string] - frets[string]) % 12

    return {**shape, "frets": [None if f is None else f + up for f in frets]}


def _up_the_neck(shapes):
    """the shapes that fit on the neck, the one closest to the nut first"""
    return sorted((shape for shape in shapes if _highest(shape) <= HIGHEST_FRET), key=_lowest)


def _open_shape(shapes, root):
    """a chord's own shape as a list, empty when it has none"""
    return [_read_shape(text) for name, text in shapes.items() if pitch_of(name) == root]


def _lowest_and_top_note(shape):
    """how high the two outer strings of a shape sound, in semitones above the low E"""
    heights = [height + f for height, f in zip(STRING_HEIGHTS, shape["frets"]) if f is not None]
    return heights[0], heights[-1]


def _new_top(shape, other):
    """the top note is the one that stands out, so this is the clearest difference"""
    return abs(_lowest_and_top_note(shape)[1] - _lowest_and_top_note(other)[1]) >= CLEARLY_HIGHER


def _sounds_different(shape, other):
    """either the lowest or the top note has clearly moved"""
    return _new_top(shape, other) or (
        abs(_lowest_and_top_note(shape)[0] - _lowest_and_top_note(other)[0]) >= CLEARLY_HIGHER
    )


def _third_in_bass(root, suffix):
    """a shape with the third as its lowest note as a list, empty when the chord has none"""
    third = next((i for i in CHORD_TYPES[suffix] if i in (3, 4)), None)
    movable = (_slide_to(_read_shape(text), root + third) for text in THIRD_IN_BASS.get(suffix, []))

    return (_open_shape(THIRD_IN_BASS_OPEN.get(suffix, {}), root) or _up_the_neck(movable))[:1]


def _fingers(frets):
    """a finger for every string that is pressed, None when a hand can't hold the shape"""
    spots = sorted((fret, string) for string, fret in enumerate(frets) if fret)
    if not spots:
        return [0] * len(frets)
    first = spots[0][0]

    def shares(string, other, fret):
        """one finger can hold both strings: the index finger as a barre, another only side by side"""
        between = frets[string:other + 1]
        return (fret == first or other == string + 1) and all(f is not None and f >= fret for f in between)

    #a finger for each string if there are enough, then a barre, then more fingers that share
    for sharing in ((), (first,), {fret for fret, _ in spots}):
        held = []
        for fret, string in spots:
            if held and held[-1][0] == fret and fret in sharing and shares(held[-1][1][-1], string, fret):
                held[-1][1].append(string)
            else:
                held.append((fret, [string]))
        if len(held) <= 4:
            break
    else:
        return None

    fingers = [0] * len(frets)
    finger = 0
    for left, (fret, strings) in zip(reversed(range(len(held))), held):
        #each fret has its own finger, as long as enough are left for the rest
        finger = max(finger + 1, min(1 + fret - first, 4 - left))
        for string in strings:
            fingers[string] = finger

    return fingers


def _notes(frets, turned):
    """the notes of a shape, low string first"""
    return [
        (open_ + turn + f) % 12
        for open_, turn, f in zip(STANDARD_TUNING, turned, frets) if f is not None
    ]


def _is_chord(notes, root, suffix):
    """only the fifth may be missing, and what is left must not be all of another chord"""
    chord, notes = build(root, suffix), set(notes)
    if notes == chord:
        return True

    fifth = (root + CHORD_TYPES[suffix][2]) % 12
    return chord - notes == {fifth} and all(
        notes != build(other, kind) for other in range(12) for kind in CHORD_TYPES
    )


def _refit(shape, turned, root, suffix):
    """a standard shape on a guitar with some strings turned, None when it doesn't work there"""
    frets = [None if f is None else f - turn for f, turn in zip(shape["frets"], turned)]
    low = next(i for i, f in enumerate(frets) if f is not None)

    def works():
        pressed = [f for f in frets if f]
        return (
            min(f for f in frets if f is not None) >= 0
            and max(pressed, default=0) <= HIGHEST_FRET
            and max(pressed, default=0) - min(pressed, default=0) <= LONGEST_STRETCH
            and _fingers(frets) is not None
            and _is_chord(_notes(frets, turned), root, suffix)
        )

    if not works():
        frets[low] = None
        if not works() or _notes(frets, turned)[0] != root:
            return None

    #open strings below the shape join in when they put the root at the bottom
    low = next(i for i, f in enumerate(frets) if f is not None)
    below = _notes([0] * low, turned)
    if root in below and set(below[below.index(root):]) <= build(root, suffix):
        frets[below.index(root):low] = [0] * (low - below.index(root))

    same_hand = [f or 0 for f in frets] == [f or 0 for f in shape["frets"]]
    return {"frets": frets, "fingers": shape["fingers"] if same_hand else _fingers(frets)}


def chord_shapes(root, suffix, tuning="standard"):
    """ways to play a chord in a tuning, the best one first"""
    #what all strings share only changes which chord the hand plays
    together = max(TUNINGS[tuning])
    turned = [turn - together for turn in TUNINGS[tuning]]
    root = (root - together) % 12
    shapes = _standard_shapes(root, suffix)

    if not any(turned):
        return shapes

    #when the best shape is lost, a full one with the root at the bottom takes its place
    if not _refit(shapes[0], turned, root, suffix):
        full = [_slide_to(_read_shape(text), root) for text in MOVABLE_SHAPES[suffix]]
        shapes = [shape for shape in _up_the_neck(full) if _refit(shape, turned, root, suffix)][:1] + shapes

    picked = []
    sounds = []  #the same notes on a standard guitar, to compare how high they are
    for shape in filter(None, (_refit(shape, turned, root, suffix) for shape in shapes)):
        sound = {"frets": [None if f is None else f + turn for f, turn in zip(shape["frets"], turned)]}
        if all(_sounds_different(sound, other) for other in sounds):
            picked.append(shape)
            sounds.append(sound)

    return picked


def _standard_shapes(root, suffix):
    """the best shape for a chord first, then ways to play it that sound different, going up the neck"""
    movable = [_slide_to(_read_shape(text), root) for text in MOVABLE_SHAPES[suffix]]
    light = [_slide_to(_read_shape(text), root + low) for low, text in LIGHT_SHAPES[suffix].items()]

    #a chord without an open shape starts with the movable one lowest on the neck
    best = (_open_shape(OPEN_SHAPES[suffix], root) or _up_the_neck(movable))[0]
    in_bass = _third_in_bass(root, suffix)
    picked = [best]

    def pick(shapes, differs, most):
        for shape in _up_the_neck(shapes):
            if (
                len(picked) + len(in_bass) < most
                and all(differs(shape, other) for other in picked)
                and all(_sounds_different(shape, other) for other in in_bass)
            ):
                picked.append(shape)
                return

    #a full shape (the first two movable ones are the fullest), a light one, then any other
    for shapes in (movable[:2], light, movable, movable):
        pick(shapes, _new_top, MOST_SHAPES)

    #only a chord that is still short of shapes gets one with a top note it already has
    for shapes in (movable, light, movable):
        pick(shapes, _sounds_different, ENOUGH_SHAPES)

    return [best, *_up_the_neck(picked[1:] + in_bass)]


def neck_positions(pcs, frets=12, tuning=STANDARD_TUNING):
    """find every fret on each string that contains one of the notes"""
    wanted = {p % 12 for p in pcs}

    return [
        [f for f in range(frets + 1) if (open_ + f) % 12 in wanted]
        for open_ in tuning
    ]


def scale_positions(pcs, frets=12, tuning=STANDARD_TUNING):
    """Find scale notes across the guitar neck"""
    positions = neck_positions(pcs, frets, tuning)

    return [
        {
            "string": string,
            "frets": string_frets,
        }
        for string, string_frets in enumerate(positions)
    ]

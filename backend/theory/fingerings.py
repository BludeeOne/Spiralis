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
  Every shape has the root as its lowest note, needs four fingers or fewer
  and never skips a string in the middle, so it can be strummed.
  tests/theory/test_fingerings.py checks all of them.

In this file
  - fret positions for a pitch class on each string
  - chord shapes with their fingers
  - scale positions on the neck
"""
from .notes import pitch_of

STANDARD_TUNING = [4, 9, 2, 7, 11, 4]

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
        "C": "x32210 x42310", "D": "xx0202 xx0102", "E": "022120 023140",
        "G": "320000 210000", "A": "x02222 x01111",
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
    "sus2": ["x13311 x13411", "xx4122 xx4123", "xx1341 xx1341"],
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

HIGHEST_FRET = 12
MOST_SHAPES = 4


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


def _slide_to(shape, root):
    """move a shape up the neck until its lowest note is the root"""
    frets = shape["frets"]
    string = next(i for i, f in enumerate(frets) if f is not None)
    up = (root - STANDARD_TUNING[string] - frets[string]) % 12

    return {**shape, "frets": [None if f is None else f + up for f in frets]}


def chord_shapes(root, suffix):
    """the best shape for a chord first, then other ways to play it going up the neck"""
    root = root % 12
    shapes = sorted(
        (_slide_to(_read_shape(text), root) for text in MOVABLE_SHAPES[suffix]),
        key=_lowest,
    )
    own = [
        _read_shape(text)
        for name, text in OPEN_SHAPES[suffix].items()
        if pitch_of(name) == root
    ]

    #a chord without an open shape starts with the movable one lowest on the neck
    best = own[0] if own else shapes[0]
    others = [
        shape for shape in shapes
        if shape["frets"] != best["frets"]
        and max(f for f in shape["frets"] if f is not None) <= HIGHEST_FRET
    ]

    return [best, *others][:MOST_SHAPES]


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

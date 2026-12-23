import pytest

from theory.chords import CHORD_TYPES
from theory.typed import NEAREST, SPELLINGS, read_chord, read_chords


def names(text):
    return [chord["name"] for chord in read_chords(text)]


@pytest.mark.parametrize(
    "text",
    [
        "C G Am F",
        "c g am f",
        "  C  G\nAm F ",
        "C, G, Am, F",
        "C - G - Am - F",
        "C-G-Am-F",
        "| C | G | Am | F |",
        "C → G -> Am → F",
        "C major G A minor F",
    ],
)
def test_ways_to_write_a_progression(text):
    assert names(text) == ["C", "G", "Am", "F"]


def test_empty_text_has_no_chords():
    assert read_chords(" , ") == []


@pytest.mark.parametrize(
    ("typed", "name", "root"),
    [
        ("Bb", "Bb", 10),
        ("bb", "Bb", 10),
        ("b", "B", 11),
        ("bbm", "Bbm", 10),
        ("B♭", "Bb", 10),
        ("f♯m", "F#m", 6),
        ("Cb", "Cb", 11),
        ("F# minor", "F#m", 6),
    ],
)
def test_roots(typed, name, root):
    [chord] = read_chords(typed)
    assert (chord["name"], chord["root"]) == (name, root)


@pytest.mark.parametrize(
    ("typed", "suffix"),
    [
        ("CM7", "maj7"),
        ("Cm7", "m7"),
        ("CMaj7", "maj7"),
        ("CMIN", "m"),
        ("CM", ""),
        ("Csus", "sus4"),
        ("C°", "dim"),
        ("C+", "aug"),
        ("Cm7(b5)", "m7b5"),
        ("C(add9)", "add9"),
    ],
)
def test_qualities(typed, suffix):
    chord = read_chord(typed)
    assert chord["suffix"] == suffix
    assert not chord["simplified"]


def test_every_chord_type_can_be_typed():
    assert set(SPELLINGS) == set(CHORD_TYPES)

    for suffix in CHORD_TYPES:
        assert read_chord("C" + suffix)["suffix"] == suffix


def test_no_spelling_means_two_chords():
    words = [word for table in (SPELLINGS, NEAREST) for group in table.values() for word in group]
    assert len(words) == len(set(words))


#these share their notes with another chord, which must not take over the name
@pytest.mark.parametrize("typed", ["Asus2", "G6", "Faug", "Bdim7", "Am6"])
def test_keeps_the_chord_that_was_typed(typed):
    assert read_chord(typed)["name"] == typed


def test_notes():
    assert read_chord("Am")["pcs"] == [0, 4, 9]


@pytest.mark.parametrize(
    ("typed", "name"),
    [("D/F#", "D"), ("Am7/G", "Am7"), ("C9", "C7"), ("Cmaj9", "Cmaj7"), ("CM9", "Cmaj7"), ("Cm9", "Cm7")],
)
def test_reads_the_nearest_chord_and_says_so(typed, name):
    chord = read_chord(typed)
    assert chord["name"] == name
    assert chord["simplified"]


@pytest.mark.parametrize(
    ("typed", "message"),
    [
        ("Em H D", "Can’t read “H”. Chords start with a letter from A to G"),
        ("Cfoo", "Try the plain chord, C or Cm."),
        ("bbfoo", "Try the plain chord, Bb or Bbm."),
        ("C/x", "Can’t read “C/x”"),
        ("e5", "E5 is a power chord"),
        ("CGAmF", "Put a space between chords: C G Am F"),
    ],
)
def test_says_what_it_cannot_read(typed, message):
    with pytest.raises(ValueError) as error:
        read_chords(typed)

    assert message in str(error.value)

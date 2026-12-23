import pytest

from theory.chords import build, chord_name, identify, identify_chroma, is_minorish, slash_name


def test_build():
    assert build(0, "") == {0, 4, 7}
    assert build(9, "m") == {9, 0, 4}
    assert build(7, "7") == {7, 11, 2, 5}
    assert build(11, "dim") == {11, 2, 5}


@pytest.mark.parametrize(
    ("notes", "expected"),
    [
        ([0, 4, 7], (0, "")),  # C
        ([9, 0, 4], (9, "m")),  # Am
        ([7, 11, 2, 5], (7, "7")),  # G7
        ([0, 4, 7, 11], (0, "maj7")),  # Cmaj7
        ([2, 5, 9, 0], (2, "m7")),  # Dm7, not F6
        ([11, 2, 5], (11, "dim")),  # Bdim
        ([2, 7, 9], (2, "sus4")),  # Dsus4
    ],
)
def test_identify(notes, expected):
    assert identify(notes) == expected


def test_identify_needs_three_notes():
    assert identify([0, 7]) is None


def test_identify_ignores_octaves():
    assert identify([0, 4, 7, 12, 16]) == (0, "")


def test_bass_breaks_ties():
    # A C E G is Am7 or C6; with C in the bass it is C6
    assert identify([9, 0, 4, 7]) == (9, "m7")
    assert identify([9, 0, 4, 7], bass=0) == (0, "6")


def test_identify_tolerates_one_ghost_note():
    assert identify([0, 4, 7, 6]) == (0, "")


def test_identify_chroma_finds_a_clean_triad():
    chroma = [0.0] * 12
    for pc in (7, 11, 2):  # G B D
        chroma[pc] = 1.0
    root, suffix, _ = identify_chroma(chroma)
    assert (root, suffix) == (7, "")


def test_identify_chroma_rejects_silence():
    assert identify_chroma([0.0] * 12) is None
    assert identify_chroma([1.0] * 5) is None


def test_names():
    assert chord_name(10, "m", flats=True) == "Bbm"
    assert slash_name(0, "", 7) == "C/G"
    assert slash_name(0, "", 0) == "C"
    assert is_minorish("m7")
    assert is_minorish("dim")
    assert not is_minorish("maj7")

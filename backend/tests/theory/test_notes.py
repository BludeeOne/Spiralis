import pytest

from theory.notes import key_spelling, name_in_key, name_of, pitch_of, uses_flats


@pytest.mark.parametrize(
    ("name", "pitch"),
    [("C", 0), ("c#", 1), ("Db", 1), ("E#", 5), ("Fb", 4), ("Cb", 11), ("B#", 0), ("Bbb", 9), (" G♯ ", 8)],
)
def test_pitch_of_parses_letters_and_accidentals(name, pitch):
    assert pitch_of(name) == pitch


@pytest.mark.parametrize("bad", ["", "H", "C$", "#"])
def test_pitch_of_rejects_bad_names(bad):
    with pytest.raises(ValueError):
        pitch_of(bad)


def test_name_of_sharp_and_flat():
    assert name_of(10) == "A#"
    assert name_of(10, flats=True) == "Bb"
    assert name_of(12) == "C"


def test_flat_keys():
    assert uses_flats(5, "major")  # F major
    assert not uses_flats(7, "major")  # G major
    assert uses_flats(2, "minor")  # D minor, one flat
    assert not uses_flats(9, "minor")  # A minor


def spelled(tonic, mode):
    return list(key_spelling(tonic, mode).values())


def test_key_spelling_uses_each_letter_once():
    assert spelled(5, "major") == ["F", "G", "A", "Bb", "C", "D", "E"]
    assert spelled(6, "major") == ["F#", "G#", "A#", "B", "C#", "D#", "E#"]
    assert spelled(1, "major") == ["Db", "Eb", "F", "Gb", "Ab", "Bb", "C"]
    assert spelled(4, "minor") == ["E", "F#", "G", "A", "B", "C", "D"]
    assert spelled(3, "minor") == ["Eb", "F", "Gb", "Ab", "Bb", "Cb", "Db"]


def test_name_in_key_outside_the_scale():
    # bVII in C major is Bb, not A#
    assert name_in_key(10, 0, "major") == "Bb"


@pytest.mark.parametrize(
    ("tonic", "leading_tone"),
    [("C", "B"), ("C#", "B#"), ("D", "C#"), ("Eb", "D"), ("E", "D#"), ("F", "E"),
     ("F#", "E#"), ("G", "F#"), ("G#", "F##"), ("A", "G#"), ("Bb", "A"), ("B", "A#")],
)
def test_name_in_key_raised_seventh_in_minor(tonic, leading_tone):
    # the V chord in A minor is E G# B, so the leading tone must be G#
    root = pitch_of(tonic)
    assert name_in_key(root + 11, root, "minor") == leading_tone

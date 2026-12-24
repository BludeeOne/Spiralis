import pytest

from theory.chords import build
from theory.progressions import detect_key, diatonic_chord, progression_name, roman_numeral, simple_numeral, song_name, suggest_next


def test_diatonic_triads_in_c_major():
    suffixes = [diatonic_chord(d, 0, "major")[1] for d in range(7)]
    assert suffixes == ["", "m", "m", "", "", "m", "dim"]


def test_minor_key_uses_major_v():
    # A minor: v would be Em, but the harmonic-minor V is E major
    assert diatonic_chord(4, 9, "minor") == (4, "")
    assert diatonic_chord(0, 9, "minor") == (9, "m")


def test_roman_numerals_in_c_major():
    assert roman_numeral(0, "", 0, "major") == "I"
    assert roman_numeral(2, "m", 0, "major") == "ii"
    assert roman_numeral(7, "7", 0, "major") == "V7"
    assert roman_numeral(11, "dim", 0, "major") == "vii°"


def test_borrowed_and_secondary_chords():
    assert roman_numeral(10, "", 0, "major") == "bVII"  # Bb in C
    assert roman_numeral(2, "", 0, "major") == "V/V"  # D major in C
    assert roman_numeral(4, "7", 0, "major") == "V7/vi"  # E7 in C


def test_v_in_g():
    assert roman_numeral(2, "", 7, "major") == "V"


def test_simple_numerals_drop_extensions():
    assert simple_numeral(0, "maj7", 0, "major") == "I"
    assert simple_numeral(9, "m7", 0, "major") == "vi"
    assert simple_numeral(7, "7sus4", 0, "major") == "V"
    assert simple_numeral(4, "7", 0, "major") == "III"  # V7/vi in full notation
    assert simple_numeral(11, "m7b5", 0, "major") == "vii"


def test_simple_numerals_in_a_minor():
    # Am F C G
    chords_played = [(9, "m"), (5, ""), (0, ""), (7, "")]
    assert [simple_numeral(r, s, 9, "minor") for r, s in chords_played] == ["i", "VI", "III", "VII"]
    assert simple_numeral(4, "7", 9, "minor") == "V"


def test_simple_numeral_outside_the_key_is_none():
    assert simple_numeral(10, "", 0, "major") is None  # Bb in C
    assert simple_numeral(8, "dim7", 9, "minor") is None  # G#dim7 in A minor


def test_suggest_next_from_v_goes_home():
    numerals = [n for _, _, n in suggest_next(7, 0, "major")]
    assert numerals[0] == "I"


def test_progression_names():
    assert progression_name(["I", "V", "vi", "IV"]) == ("Pop", "uplifting and familiar")
    assert progression_name(["ii7", "V7", "I"]) == ("Jazz", "strong resolution")
    assert progression_name(["I", "ii"]) is None


def chords(*pairs):
    return [sorted(build(root, suffix)) for root, suffix in pairs]


def test_detect_key_major():
    # G C D G
    assert detect_key(chords((7, ""), (0, ""), (2, ""), (7, ""))) == (7, "major")


def test_detect_key_minor():
    # Am Dm E Am
    assert detect_key(chords((9, "m"), (2, "m"), (4, ""), (9, "m"))) == (9, "minor")


def test_detect_key_pop_progression_starting_on_vi():
    # Am F C G is still C major
    assert detect_key(chords((9, "m"), (5, ""), (0, ""), (7, ""))) == (0, "major")


def test_detect_key_from_a_short_v_to_i():
    # Dm G C, where the ending is what tells C major from its neighbors
    assert detect_key(chords((2, "m"), (7, ""), (0, ""))) == (0, "major")


@pytest.mark.parametrize(
    "ending",
    [
        [(0, ""), (5, "")],  # C F looks like V -> I in F
        [(9, "m"), (2, "m")],  # Am Dm looks like v -> i in D minor
        [(2, "m"), (7, "")],  # Dm G looks like v -> I in G
    ],
)
def test_detect_key_stays_put_inside_the_key(ending):
    # C G Am F, then two more chords from C major
    song = [(0, ""), (7, ""), (9, "m"), (5, "")]
    assert detect_key(chords(*song, *ending)) == (0, "major")


def test_detect_key_two_chords_stay_in_the_key_of_the_first():
    # C F is I IV in C before it is V I in F
    assert detect_key(chords((0, ""), (5, ""))) == (0, "major")


def test_detect_key_follows_the_suggestions():
    # the first suggestion, over and over, never leaves the key it came from
    song = [(0, ""), (7, ""), (9, "m"), (5, "")]

    for _ in range(12):
        root, suffix, _numeral = suggest_next(song[-1][0], 0, "major")[0]
        song.append((root, suffix))
        assert detect_key(chords(*song)) == (0, "major")


def test_detect_key_still_hears_a_key_change():
    # C F G C, then A minor with its E7
    song = [(0, ""), (5, ""), (7, ""), (0, "")]
    change = [(9, "m"), (2, "m"), (4, "7"), (9, "m"), (2, "m"), (4, "7")]
    assert detect_key(chords(*song, *change)) == (9, "minor")


def test_detect_key_empty():
    assert detect_key([]) is None


def test_song_name_reads_the_last_chords():
    song = [(2, "m"), (0, ""), (7, "7"), (9, "m7"), (5, "")]
    assert song_name(song, 0, "major") == ("Pop", "uplifting and familiar")


def test_song_name_with_a_chord_outside_the_key():
    assert song_name([(0, ""), (7, ""), (10, ""), (5, "")], 0, "major") is None  # C G Bb F

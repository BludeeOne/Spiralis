import pytest

from theory.chords import build, is_minorish
from theory.progressions import detect_key
from theory.styles import STYLES, loop_chords, style_loops, suggest_in_style

C, DM, EM, F, G, AM = (0, ""), (2, "m"), (4, "m"), (5, ""), (7, ""), (9, "m")
LOOPS = [(style, mode, loop) for style, modes in STYLES.items() for mode, loops in modes.items() for loop in loops]


def next_chords(song, style, tonic=0, mode="major"):
    return [(root, suffix) for root, suffix, _numeral in suggest_in_style(song, style, tonic, mode)]


@pytest.mark.parametrize(("style", "mode", "loop"), LOOPS)
def test_numerals_say_whether_each_chord_is_minor(style, mode, loop):
    # "VI" typed where "vi" was meant would quietly suggest another chord than the list shows
    for numeral, (_root, suffix) in zip(loop.split(), loop_chords(loop, 0, mode), strict=True):
        assert numeral.islower() == is_minorish(suffix)


def test_the_longest_match_comes_first():
    # C Am F is most of I vi IV V, so G comes before the C of I V vi IV
    assert next_chords([C, AM, F], "pop")[0] == G


def test_the_same_chord_leads_elsewhere_in_another_style():
    song = [C, AM, F, G]
    assert next_chords(song, "happy") == [C]
    assert next_chords(song, "emotional") == [AM, F]


def test_the_end_of_a_loop_leads_back_to_its_start():
    assert next_chords([C, F, G], "punk")[0] == C


def test_at_most_three_different_chords():
    found = next_chords([C], "happy")
    assert found == [F, G, DM]


def test_suggestions_follow_the_key():
    # D Bm G in D major is C Am F moved up a step
    assert next_chords([(2, ""), (11, "m"), (7, "")], "pop", tonic=2)[0] == (9, "")


def test_suggestions_come_with_their_numeral():
    assert suggest_in_style([C, AM, F], "pop", 0, "major")[0] == (7, "", "V")


def test_sevenths_count_as_the_plain_chord():
    assert next_chords([(0, "maj7"), (9, "m7"), (5, "maj7")], "pop") == next_chords([C, AM, F], "pop")


def test_a_repeated_chord_counts_once():
    assert next_chords([C, C, AM, AM, F, F], "pop") == next_chords([C, AM, F], "pop")


@pytest.mark.parametrize("style", STYLES)
def test_a_key_and_its_relative_suggest_the_same(style):
    # an A minor song is often read as C major
    for song in ([AM], [AM, F], [C, G], [F]):
        assert next_chords(song, style) == next_chords(song, style, tonic=9, mode="minor")


def test_minor_loops_use_the_major_v():
    # Am Dm F, then E
    assert next_chords([AM, DM, F], "emotional")[0] == (4, "")


def test_a_styles_loops_in_a_key():
    # D major: I IV V, I V IV, I V vi IV, then the minor loop from B minor, i VI VII
    assert style_loops("punk", 2, "major") == [
        [(2, ""), (7, ""), (9, "")],
        [(2, ""), (9, ""), (7, "")],
        [(2, ""), (9, ""), (11, "m"), (7, "")],
        [(11, "m"), (7, ""), (9, "")],
    ]


def test_no_suggestions_when_the_chord_is_not_in_the_style():
    assert next_chords([(10, "")], "punk") == []  # Bb in C
    assert next_chords([], "punk") == []


@pytest.mark.parametrize(("style", "mode", "loop"), LOOPS)
def test_playing_a_loop_keeps_its_key(style, mode, loop):
    # or the suggestions would jump to another key halfway through
    home = 0 if mode == "major" else 9
    song = loop_chords(loop, home, mode) * 2

    for n in range(1, len(song) + 1):
        assert detect_key([sorted(build(*chord)) for chord in song[:n]]) in [(0, "major"), (9, "minor")]

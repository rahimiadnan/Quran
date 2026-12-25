"""Arabic text helpers. These never alter stored text; they compute derived views for counting."""
import re

# Harakat, small high/low Quranic marks (incl. small waw/ya, pause marks), dagger alif, tatweel.
_MARKS = re.compile('[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]')


def strip_marks(text):
    return _MARKS.sub('', text or '')


def skeleton_letters(text):
    """Written letters only (consonant skeleton): marks removed, alif wasla counted as alif, spaces dropped."""
    return strip_marks(text).replace('\u0671', '\u0627').replace(' ', '')

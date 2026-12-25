"""Acceptance tests for the built datasets (Issue #2). Run: python -m unittest discover -s scripts/tests"""
import collections
import json
import math
import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
from qdata.text import skeleton_letters  # noqa: E402

BUILD = os.path.join(ROOT, 'data', 'build')


def load(name):
    with open(os.path.join(BUILD, name), encoding='utf-8') as f:
        return json.load(f)


def table(name):
    t = load(name)
    return [dict(zip(t['columns'], r)) for r in t['rows']]


class DataTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.surahs = load('surah.json')
        cls.ayahs = table('ayah.json')
        cls.words = table('word.json')
        cls.layout = table('layout_b.json')

    def test_counts(self):
        self.assertEqual(len(self.surahs), 114)
        self.assertEqual(len(self.ayahs), 6236)
        self.assertEqual(len(self.words), 77429)

    def test_surah_ayah_counts_match_text(self):
        per_surah = collections.Counter(a['surah'] for a in self.ayahs)
        for s in self.surahs:
            self.assertEqual(per_surah[s['id']], s['ayah_count'], s['id'])

    def test_every_ayah_has_words(self):
        with_words = {(w['surah'], w['ayah']) for w in self.words}
        self.assertEqual(with_words, {(a['surah'], a['ayah']) for a in self.ayahs})

    def test_basmala_1_1_has_4_words_and_19_letters(self):
        b = self.ayahs[0]
        self.assertEqual((b['surah'], b['ayah']), (1, 1))
        self.assertEqual(len(b['text'].split(' ')), 4)
        self.assertEqual(len(skeleton_letters(b['text'])), 19)
        self.assertEqual(sum(1 for w in self.words if (w['surah'], w['ayah']) == (1, 1)), 4)

    def test_unnumbered_basmala_prefixes(self):
        prefixed = [a for a in self.ayahs if a['basmala_prefix_words']]
        self.assertEqual(len(prefixed), 112)
        self.assertNotIn(9, {a['surah'] for a in prefixed})

    def test_global_verse_3854_is_37_66(self):
        a = self.ayahs[3854 - 1]
        self.assertEqual((a['surah'], a['ayah']), (37, 66))

    def test_sum_of_verse_numbers_is_prime_333667(self):
        total = sum(a['ayah'] for a in self.ayahs)
        self.assertEqual(total, 333667)
        self.assertTrue(all(total % p for p in range(2, math.isqrt(total) + 1)))

    def test_log_identity_from_math_pdf(self):
        value = 29 * math.log(2) + 57 * math.log(3) + 28 * math.log(7)
        self.assertAlmostEqual(value, 137.2076528, places=6)

    def test_every_word_has_a_layout_position_on_604_pages(self):
        placed = collections.Counter((r['surah'], r['ayah'], r['word']) for r in self.layout)
        keys = {(w['surah'], w['ayah'], w['word']) for w in self.words}
        self.assertEqual(set(placed), keys)
        self.assertEqual(len({r['page'] for r in self.layout}), 604)
        self.assertEqual({k: c for k, c in placed.items() if c > 1}, {(37, 130, 3): 2})

    def test_layout_x_within_line(self):
        for r in self.layout:
            self.assertTrue(0 < r['x'] < 1 and 0 < r['width'] <= 1, r)

    def test_translations_cover_every_ayah(self):
        keys = [(a['surah'], a['ayah']) for a in self.ayahs]
        for name in ('translation_ms.json', 'translation_en.json'):
            rows = table(name)
            self.assertEqual([(r['surah'], r['ayah']) for r in rows], keys, name)
            self.assertTrue(all(r['text'].strip() for r in rows), name)

    def test_translation_credits(self):
        en = load('translation_en.json')
        self.assertTrue(en['translator'] and en['version'])
        self.assertEqual(load('translation_ms.json')['translator'], 'Abdullah Muhammad Basmeih')


if __name__ == '__main__':
    unittest.main()

# Data sources

The project is **non-commercial**. Record every dataset here before it is used.

| Dataset | Repository / origin | Used for | Licence | Status |
|---|---|---|---|---|
| Quranic Arabic Corpus morphology v0.4 (corrected fork) | `github.com/mustafa0x/quran-morphology` (from corpus.quran.com) | Words, lemma, root, grammatical number, prefixes/suffixes | QAC: GPL [NEEDS EXTERNAL CHECK]; fork has no licence file | Spike only |
| Madani 15-line layout (glyph → page/line/order, word mapping) | `github.com/quran/quran.com-images` `sql/02-database.sql` | Layout B for Tawafuq | Code GPL; data terms [NEEDS EXTERNAL CHECK] | Spike only |
| QCF page fonts (`QCF_P001–P604`, `QCF_BSML`) | `github.com/quran/quran.com-images` `res/fonts` | Glyph widths → x-coordinates; mushaf rendering | Owned by King Fahd Quran Complex [NEEDS EXTERNAL CHECK] | Spike only |
| QuranHub snapshot | `github.com/misraj-ai/quranhub` | Candidate for MS/EN translations | Non-Commercial License (Misraj AI) | Not used yet |

Downloaded files live in `spike/data/` and `data/raw/` and are not committed.

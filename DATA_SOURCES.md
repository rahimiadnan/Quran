# Data sources

The project is **non-commercial**. Every dataset is recorded here before use. Upstream sources are pinned to a commit in [data/sources.json](data/sources.json) and verified by SHA-256 when downloaded (`npm run data:fetch`). Downloaded files live in `data/raw/` and are not committed; only the built datasets in `data/build/` are committed, with checksums in [data/checksums.json](data/checksums.json).

## In use (Phase 1)
| Dataset | Origin (pinned) | Used for | Licence / terms |
|---|---|---|---|
| Tanzil Quran Text, Uthmani | tanzil.net, via `risan/quran-json` `data/tanzil/uthmani.json` @ `73a9326` (SHA-256 matches the hash published in that repo's `data/meta/sources.json`) | `ayah.json` text, verbatim | © 2007-2021 Tanzil Project, CC BY 3.0. Verbatim copies only; changing the text is not allowed. https://tanzil.net/docs/text_license |
| Tanzil metadata | tanzil.net `quran-data.xml`, via `risan/quran-json` `data/tanzil/chapters.json` @ `73a9326` | `surah.json` names (Arabic, transliteration, English), type, verse counts | Tanzil Project, CC BY 3.0 |
| Quranic Arabic Corpus morphology v0.4 (corrected fork) | corpus.quran.com, via `mustafa0x/quran-morphology` `quran-morphology.txt` @ `8f38b39` | `word.json`, `segment.json`: segments, POS, lemma, root, features | QAC: GNU GPL [NEEDS EXTERNAL CHECK]; fork has no licence file |
| Madani 15-line layout | `quran/quran.com-images` `sql/02-database.sql` @ `dbda568` | `layout_b.json` page/line/order and glyph-to-word mapping | Code GPL; data terms [NEEDS EXTERNAL CHECK] |
| QCF page fonts (`QCF_P001–P604`, `QCF_BSML`) | `quran/quran.com-images` `res/fonts` @ `dbda568` | Glyph advance widths → x-positions in `layout_b.json`. Fonts are not redistributed | Owned by King Fahd Quran Complex [NEEDS EXTERNAL CHECK] |

### Known differences between sources (recorded in `data/build/manifest.json`)
- Tanzil prefixes verse 1 of surahs 2–114 (except 9) with the unnumbered Basmala (4 words). Two of these use the spelling بِّسْمِ. `ayah.json` keeps the text verbatim and marks the prefix in `basmala_prefix_words`.
- QAC writes بعدما as one word where Tanzil writes بعد ما (2:181, 8:6, 13:37).
- Tanzil and Layout B split إل ياسين (37:130) into two words; QAC treats it as one.
- Word totals therefore depend on the recipe: Tanzil tokens 77,881 (77,433 without unnumbered Basmalas); QAC words 77,429.

## Translations (approved)
| Language | Edition | Origin (pinned) | Built file | Terms |
|---|---|---|---|---|
| Malay | Abdullah Muhammad Basmeih | tanzil.net, via `fawazahmed0/quran-api` `editions/msa-abdullahmuhamma.json` @ `93e6f64` | `translation_ms.json` | Repository: Unlicense. Translation from Tanzil; Tanzil translation terms apply [NEEDS EXTERNAL CHECK] |
| English | Saheeh International (Noor International Center), QuranEnc version 1.1.2 | quranenc.com, via `risan/quran-json` `data/quranenc/english_saheeh.json` @ `73a9326` | `translation_en.json` (text and footnotes verbatim) | QuranEnc permits verbatim republishing with credit and version [NEEDS EXTERNAL CHECK] |

Malay surah names use the Tanzil transliteration (`name_translit`) for now.

## Project-authored data
| File | Contents |
|---|---|
| `data/claims.json` | Claims quoted from the article (ART), Al-Faqih 2024 (MATH), Hussain 2023 (TWF) and web articles (WEB, with URL), with recipes, variants and reasons |
| `data/control_pairs.json` | 24 opposite/complementary word pairs chosen by this project as a Chance Meter control set |
| `data/curated/ayat_kursi.json` | Sentence boundaries of 2:255 for the ring diagram, curated from the article's description |
| `data/curated/golden_age.json` | Golden Age mathematicians as described in the article (not verified; [NEEDS EXTERNAL CHECK]) |
| `data/curated/tawafuq_teaser.json` | Layout B spreads for passages discussed by TWF (presets in the Tawafuq Map) |
| `data/curated/tawafuq_words.json` | Words analysed on the Tawafuq Map (exact QAC lemmas), tolerances and baseline settings |
| `data/curated/ask_dictionary.json` | Everyday Malay/English keywords mapped to exact QAC lemmas for Tanya (Ask), with themes and usage notes; reviewed by the project owner, every lemma checked against the corpus by a test |
| `data/curated/signs.json` | Ayat & Sains: 45 verses often linked to science. Field, verse reference and link follow the cards of dailymuslim.org/quran-miracles (and questionsonislam.com for aṭ-Ṭāriq); all wording (claim, classical reading, label) is this project's own summary. Scientific statements are summaries [NEEDS EXTERNAL CHECK against the linked sources]. A test checks every key root occurs in its passage |
| `data/curated/revelation_order.json` | Order of revelation from Tanzil quran-data (Egyptian standard edition, CC BY 3.0); a test checks it is a permutation consistent with the Makki/Madani labels [NEEDS EXTERNAL CHECK against tanzil.net] |
| `data/curated/names.json` | 39 named figures (Allah, 25 prophets, others) mapped to exact QAC lemmas for the Star Map; Ṣāliḥ and Dhul-Kifl are restricted to their verses because the same lemmas are also ordinary words |
| `data/curated/vocab500.json` | Short Malay/English glosses for the 500 most frequent QAC lemmas (order checked against the corpus by a test). Written by this project; the ranking idea follows hafiz-quran.com/top-500-words-in-the-quran, but no text was copied [NEEDS EXTERNAL CHECK by an Arabic teacher] |
| `data/curated/moods.json` | Verse references for 12 moods and 29 Quranic duas, with short labels; verse text and translations come from data/build. A test checks every reference [NEEDS EXTERNAL CHECK by an ustaz] |
| `data/curated/mushaf_index.json` | First verse and number of text lines on each Layout B page, and the 30 juz starts; derived from `data/build/layout_b.json` |

## Evaluated, not used
| Dataset | Reason |
|---|---|
| `misraj-ai/quranhub` snapshot dump | Non-Commercial License; the dump is a sample (1,000 rows per large table), so it cannot supply complete translations |
| QuranEnc Malay | No Malay edition in the QuranEnc catalogue (Indonesian only) |
| ummahapi.com, mengaji.my API | Web APIs, not pinnable to a commit and not reachable from the build sandbox; could be reconsidered later |
| Quran Foundation API | Requires API client credentials |

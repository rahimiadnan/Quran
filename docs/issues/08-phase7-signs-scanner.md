# Phase 7 — Ayat & Sains (Signs & Science) and Pengimbas Jarak (Distance Scanner)

## Tasks
### Ayat & Sains — `#/signs`, `#/signs/<id>`
- `data/curated/signs.json`: 45 signs — the 44 cards of dailymuslim.org/quran-miracles (same field, verse reference and link) plus aṭ-Ṭāriq (86:1–3, from questionsonislam.com).
- All wording is our own (no text copied from the sources): the modern claim, the classical reading, and an honest label:
  - **Selari dengan pemerhatian / Descriptive match** (14): the verse describes something observable without new meanings for its words.
  - **Tafsiran moden / Modern interpretation** (27): depends on a modern reading of a word or phrase.
  - **Dipertikaikan / Disputed** (4): the reading conflicts with the grammar, the context or the science (ants, crow, memory outside the brain, hearing before sight).
- Live from the data: the verbatim Tanzil verse with the key root highlighted, the Malay/English translation, and root statistics (occurrences, surahs, lemmas linking into Tanya).
- Filters by field and label; source link, quran.com link and related claim.

### Pengimbas Jarak — `#/scan`
| Tool | What it does | Baseline |
|---|---|---|
| Distance (`m=distance&a=s:a:w&b=s:a:w`) | Letters, words and verses between two words; all 24 letter recipes (start/between/inclusive × small letters × spaces × Basmala) with a target-number highlight; the span text | How many recipes give the target |
| Number hunter (`m=hunt&n=&u=&s=`) | Word pairs exactly N apart in one surah or the whole Quran (binary search, exact) | Counts for the 20 neighbouring numbers |
| Ratios (`m=ratio&x=&tol=&set=`) | Surah pairs whose surah numbers, verse counts or word counts have a ratio within ±tol% | Share of 400 random targets (±20%) that also find a match |

### Claims (source `WEB`)
- `web-sirius-861` — "861 letters between Star and Earth": **not reproduced** (860; 24 recipes give 854–1,144). Free parameter: the unit (centi-light-years). Chance: 27 other pairs in surah 53 are 861 apart; neighbours average 36.
- `web-sirius-radius` — "1.711 = 91/53": arithmetic right, overstated precision (0.35% off); 27 surah pairs as close, 77/45 closer.
- `web-tariq-root` — root ط ر ق: **reproduced**; the note gives the classical meaning (night visitor) and explains that pulsar "sounds" are converted radio pulses.

## Acceptance criteria
- Hunter results equal a brute-force count for every unit and position (unit test).
- Every sign's key root occurs in its passage; every sign has Malay and English text (unit test).
- Playwright: Sirius distance 860, 0 of 24 recipes give 861, hunt 861 → 27 and 860 → 40; signs filter (45 → 11 astronomy), Ṭāriq detail shows ط ر ق and links to its claim; no horizontal scroll at 360 px on the new pages.

## Notes
- Letter counts follow the project rule (Tanzil Uthmani skeleton, marks removed). "Small letters" adds ٰ ۥ ۦ, which approximates standard (imlāʾī) spelling. Counters on other sites use other texts and rules, so a difference of a few letters is expected.
- Scientific statements in `signs.json` are short summaries [NEEDS EXTERNAL CHECK against the linked sources].

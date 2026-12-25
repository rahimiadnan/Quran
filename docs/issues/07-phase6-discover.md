# Phase 6 — Teroka (Discover)

## Tasks
`#/discover` with five modules. Each one shows a result next to a baseline and a plain-language verdict; all run in the browser on the pinned data (deterministic, seeded).

| Module | Measure | Baseline |
|---|---|---|
| Word pairs | Control pairs (`data/control_pairs.json`) exactly equal under the default recipe and under any of 12 recipes (number × pronouns × prefixes) | All comparable lemma pairs (≥ 10 occurrences, counts within a factor of 2) |
| Verse-ending rhyme | Share of consecutive verses with the same final letter; verse-final vs word-final letter shares; 114-surah strip | Same verses in random order within each surah (exact expectation) |
| Ring structure | Mean Jaccard of noun/verb lemmas between verse i and n+1−i | 200 seeded random verse orders per surah; summary across all surahs with ≥ 6 verses vs the ~5% expected by chance |
| Adjacent surahs | Jaccard of noun/verb lemma sets for surah k and k+1, by distance | Percentile among all other surahs, and among surahs with similar vocabulary size (±25%) |
| Muqatta'at letters | Share of each opening letter in its surah vs the whole Quran; rank among 114 surahs | No link → about half above average, median rank ≈ 57 |

## Acceptance criteria
- The one-pass pair table agrees with the recipe engine for every control pair and recipe (unit test).
- The verdict texts are guarded by tests against the pinned data (if the data changes, the wording must be revisited).
- Playwright: each tab renders its result; the ring surah choice is in the URL; no horizontal scroll at 360 px.

## Findings (Tanzil/QAC as pinned)
- Word pairs balance about as often as random comparable pairs; allowing more recipes raises both.
- Verse-ending rhyme is clearly above the baseline — a known stylistic feature (fawasil), not a numerical pattern.
- Ring hits across surahs are no more than chance predicts.
- Adjacent-surah similarity is mostly explained by size; a modest effect remains (thematic groups such as the Ha-Mim surahs).
- Muqatta'at letters are close to chance overall; ق (50) and ن (68) are in the top 10.

## Deferred
- Prophet-name alignment on the mushaf page (needs the Tawafuq layout work to settle on Hayrat data first).

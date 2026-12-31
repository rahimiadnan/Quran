# Phase 8 — Balai Cerap (Observatory)

## Tasks
`#/cerap?v=overview|dictionary|stars|roots` (Star Map sub-view `t=prophets|names|bridges|chrono`). All numbers are computed in the browser from the pinned Tanzil/QAC data.

| View | Shows | Honesty layer |
|---|---|---|
| Tinjauan (Overview) | Totals (surahs, verses, words, letters, lemmas, roots, hapax, Allah, Makki/Madani); skyline of word counts in revelation or mushaf order; words per verse | Counting method stated; revelation order labelled as a traditional reconstruction |
| Kamus Hidup (Living Dictionary) | Lemmas by frequency (option: only words with a root), rare gems (lemmas used once), search (Malay/English via the Ask dictionary, Arabic by letters or root), 114-cell heatmap | Links to Tanya for the full evidence list |
| Peta Bintang (Star Map) | Arc maps: prophets in the same verse; mentions around a chosen name (default Allah); bridges (lemmas in exactly two surahs) in mushaf order and in revelation order | Expected co-mentions = va·vb / 6,236 with a Bonferroni-corrected Poisson test; expected bridges from a configuration model; circularity caution for revelation order |
| Hutan Akar (Root Forest) | Radial tree of any root: branches = lemmas sized by count; presets, typed root, random root | Roots as in QAC |

## Data
- `data/curated/revelation_order.json` — Tanzil (Egyptian standard edition).
- `data/curated/names.json` — 39 named figures; Ṣāliḥ (9 verses) and Dhul-Kifl (21:85, 38:48) pinned by verse.

## Acceptance criteria
- Unit tests: totals (114, 6,236, 77,429, 4,763, 1,651, 1,958, 2,699, 86/28); revelation order is a permutation matching the Makki/Madani labels; root علم = 854 with عَلِمَ 382; every name found; the texts about Ishaq–Yaqub, Musa–Harun, Allah–Musa (below expected), Allah–Isa (above) and bridges (revelation > mushaf > chance) are guarded.
- Playwright: overview total, skyline 114 bars, heatmap 114 cells, dictionary search, star map summaries and tab in the URL, root صبر = 103; no horizontal page scroll at 360 px.

## Findings (pinned data)
- 22 of 103 linked name pairs co-occur far above chance — families (Ibrahim, Ishaq, Yaqub; Musa, Harun; Dawud, Sulayman) and lists of prophets.
- Allah is named in the same verse as Musa less often than independence predicts (narrative passages), and with Isa more than twice as often (passages on belief).
- Rare vocabulary links neighbouring surahs: 1.35× chance in mushaf order, 2× in revelation order — partly circular, since the traditional order used style and content.

# Phase 4 — Tawafuq Map

## Tasks
- Alignment rules with one closed-book geometry: vertical (same page), facing (1|2, 3|4, …), back-to-back (2|3, 4|5, …) and needle (same physical point up to 6 pages away).
- Build-time statistics for Allah and about 20 notable lemmas (`data/curated/tawafuq_words.json`): observed alignment vs. a seeded random-word baseline on the same pages, per type and tolerance; per-page density.
- Map hub `#/tawafuq`: Atlas (604-page heatmap), Pages (any spread, alignment lines, cross-page rings, presets from TWF), 3D stack (Three.js needle), Statistics (per word, all-words matrix, multiple-comparison summary).
- Label every view "Layout B"; state clearly that the Hayrat claim cannot be tested until Hayrat layout data exists.

## Acceptance criteria
- Node and browser alignment rules pass the same test cases.
- Statistics are deterministic (seeded) and cached by input hash.
- Playwright: atlas has 604 cells and opens a spread; statistics show 4 rows and the summary; 3D stack shows its summary; no horizontal scroll at 360 px.

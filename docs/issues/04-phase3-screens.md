# Phase 3 — Learning Path, visualisation screens and Tawafuq teaser

## Tasks
- Laluan Pembelajaran: the 3 steps in `docs/SPEC.md` §9, a visible Langkau (Skip) button and the Penjelajah badge.
- Claims Wall with filters for source, verdict, flag and category.
- Claim Detail: recipe toggles, animated counter, 114-segment Surah Barcode, evidence list with highlighted Arabic, permalink that encodes the recipe.
- Balance Scale, Surah 112 Symmetry Ribbon (hijā'ī/Abjad toggle), Ayat al-Kursi ring diagram, Formula Lab with Sensitivity View, Golden Age timeline.
- Tawafuq teaser: 3 curated Layout B spreads rendered from `layout_word`, with alignment lines and the caption:
  "Layout B (Madani 15 baris). Nombor halaman mungkin berbeza daripada mushaf Hayrat."
  Show the spike's chance result next to it.

## Acceptance criteria
- Playwright: complete the Learning Path → open the yawm claim → toggle the recipe → count changes → copy permalink → permalink reproduces the same count.
- Lighthouse accessibility ≥ 90.
- Works on a 360 px wide screen, in `ms`, `en` and `ar` (RTL).

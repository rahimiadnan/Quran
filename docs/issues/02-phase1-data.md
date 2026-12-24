# Phase 1 — Data pipeline

Start from the working prototypes in `spike/` (`morph.py`, `layout.py`, `fetch_data.py`).

## Tasks
- `scripts/fetch_data.py`: download sources into `data/raw/` and verify SHA-256 against `data/checksums.json`.
- `scripts/build_data.py`: produce `data/build/` artefacts:
  - `surah` (id, name_ar, name_ms, name_en, ayah_count)
  - `ayah` (surah, ayah, global_index 1–6236, text_uthmani)
  - `word` (surah, ayah, position, form, lemma, root, pos, number, gender, prefixes[], suffixes[])
  - `layout_word` (layout_id = "B", page, line, order, x_centre, width, surah, ayah, position)
- Size budget: compressed artefacts small enough for in-browser loading; split by table if needed.
- Translations (MS/EN): report candidate sources and licences in `DATA_SOURCES.md`. **Stop and wait for approval before ingesting.**

## Acceptance tests (Vitest or pytest)
- 114 surahs, 6,236 ayahs, 77,429 words.
- Basmala 1:1 has 4 words and 19 letters (consonant-skeleton rule).
- Global verse 3854 resolves to 37:66.
- Σ over surahs of (1 + … + n) = 333,667; 333,667 is prime.
- ln(2²⁹ × 3⁵⁷ × 7²⁸) ≈ 137.2076528.
- Every `word` row joins to exactly one `layout_word` row on 604 pages.
- CI fails if any raw file checksum changes.

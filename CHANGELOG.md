# Changelog

## Unreleased
### Polish
- CI: GitHub Actions moved to v7 (Node 24 runtime); removes the Node.js 20 deprecation warning.
- Arabic (`ar`) added to every claim title, note, reason and variant label in `data/claims.json`, and to the control-pair labels; a test enforces MS/EN/AR completeness. The ℏ claim's outdated "Phase 3" note was corrected.
- Accessibility: header cells for the Tawafuq stats and claim checks tables (Lighthouse accessibility 100 on home, claim, learn and Tawafuq pages).

### Phase 3 — Learning Path, screens and Tawafuq teaser (#4)
- Hash-routed app (`#/learn`, `#/claims`, `#/claim/<id>?r=…`, `#/lab`, `#/kursi`, `#/timeline`, `#/tawafuq`), Malay first with English and Arabic (RTL).
- Laluan Pembelajaran: tap-to-count Basmala (19 letters), live yawm recipe demo on real data (3 different answers to continue), chance simulator; Skip on every step; Penjelajah badge.
- Claims Wall with source/verdict/flag/category filters; Claim Detail with recipe toggles, animated live count, 114-surah barcode, balance scale for word pairs, evidence list that opens the verbatim Tanzil verse with the Malay/English translation, checks, variants, Chance Meter and a permalink encoding the recipe.
- Surah 112 letter ribbon (hija'i/Abjad), Ayat al-Kursi ring (curated segmentation), Formula Lab (G exponent and Surah 2 verse count; QC_Light), Golden Age timeline (article content, external check tagged).
- Tawafuq teaser: Layout B spreads for passages discussed by Hussain (2023) with alignment lines and tolerance slider; observed vs. seeded random baseline (`scripts/tawafuq-stats.mjs`), computed at build time.
- `scripts/copy-data.mjs` (runs before dev/build, also on Cloudflare) copies `data/build` into `apps/web/public/data` and derives `meta.json` and `tawafuq_teaser.json`.
- Charts are hand-written SVG (no D3 dependency).
- Tests: permalink, router and Tanzil/QAC token mapping; Playwright flow (Learning Path → yawm claim → toggle → permalink reproduces the count), evidence, Tawafuq stats and 360 px checks on every screen.

### Phase 2 — Recipe engine and claim registry (#3)
- `apps/web/src/engine/`: recipe engine (lemma/root/stem/surface; number, gender, prefix, pronoun-suffix, compound, Basmala 1:1 and scope toggles) with per-word inclusion reasons; typed checks; safe arithmetic parser (no `eval`); G and ℏ formulas recomputed from the data; verdict and flag logic; Chance Meter (divisibility, word-pair control set, recipe spread, G sensitivity).
- `data/claims.json`: 39 claims from the article, MATH and TWF, with exact quotes, recipes, variants, declared reasons and Malay/English titles.
- `data/control_pairs.json`: 24 project-chosen opposite/complementary pairs for the word-pair balance baseline.
- `word.json` now includes `suffix_tags` (distinguishes pronoun suffixes from compounds such as يومئذ).
- 56 engine tests: every recipe toggle, spike regressions (yawm 445/375/365/233; Allah 2,699/2,698) and the verdict of every claim.
- Test files type-check under `tsconfig.test.json` (Node types); the app bundle excludes them.

### Phase 1 — Data pipeline (#2), Arabic data
- `scripts/fetch_data.py` downloads pinned sources (`data/sources.json`) into `data/raw/` and verifies SHA-256.
- `scripts/build_data.py` builds deterministic `data/build/` datasets: `surah`, `ayah` (Tanzil Uthmani, verbatim), `word` and `segment` (QAC morphology), `layout_b` (Madani 15-line, x-positions from QCF glyph widths), `manifest`.
- Built datasets are registered in `data/checksums.json`; `.gitattributes` prevents line-ending conversion.
- 12 acceptance tests (`npm run test:data`); CI runs them, and a new `Data reproducibility` workflow re-fetches, rebuilds and diffs.
- Translations: Malay (Abdullah Muhammad Basmeih, via `fawazahmed0/quran-api`) and English (Saheeh International, QuranEnc v1.1.2) in `translation_ms.json` / `translation_en.json`. Malay surah names use the Tanzil transliteration for now.

### Deployment
- Cloudflare Pages Git integration deploys `main` to https://quran-pattern-explorer.pages.dev/. Removed the unused token-based deploy job from CI.

### Phase 0 — Scaffold (#1)
- `apps/web`: React + Vite + TypeScript + Tailwind v4 (design tokens in `src/index.css` `@theme`).
- i18next with Bahasa Melayu default, English and Arabic; Arabic sets `dir="rtl"`; choice persists in `localStorage`. Strings live in `locales/{ms,en,ar}/common.json`.
- Malay placeholder home page with the three entry points (Sahkan, Peta, Tanya) marked "Akan datang".
- Data integrity check `scripts/check-checksums.mjs` with manifest `data/checksums.json` (empty until Phase 1).
- Tests: Vitest (i18n default, locale key parity, RTL switch), `node --test` for the checksum script, Playwright (RTL switch + reload, 360 px layout).
- GitHub Actions CI: lint → unit tests → data check → build → Playwright. Cloudflare Pages deploy job is gated on the `CLOUDFLARE_PAGES_ENABLED` repository variable and uses `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` secrets.
- npm workspaces not used; root `package.json` forwards scripts to `apps/web`.

### Planning
- Feasibility spike (`spike/`): morphology counts, Madani layout x-coordinates from QCF fonts, Tawafuq chance baseline, claim checks.
- Specification (`docs/SPEC.md`), Copilot instructions (`.github/copilot-instructions.md`) and phase issues (`docs/issues/`).

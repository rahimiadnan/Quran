# Changelog

## Unreleased
### Progress backup
- Footer "My progress: Download / Restore" saves this browser's progress (language, Learn badge, Hafazan and Kosa Kata) to a JSON file and restores it on another device. No account or server; the file is validated and replaces the progress on the device after confirmation. Keys are listed in `apps/web/src/lib/backup.ts`, and a test fails if a page stores a new key with `useStored` without adding it there.

### Phase 9 — Hafazan, Kosa Kata 500, Ayat Ikut Rasa (#10)
- `#/hafazan` (Memorise): a daily triple dose — new lesson (sabaq), recent review (sabqi, last N lessons) and long revision (manzil/dor, all older lessons rotated over a cycle). Lessons of about N lines (estimated from the text lines of each Madani page), never splitting a verse or crossing a surah; Juz 30-first or mushaf order; completion estimate; page and juz for each lesson. Practice mode with repetition patterns (10-5-3, 20-20, 5-3-1): look → recall (first-letter hints or hidden, tap to reveal) → link, with a tap counter. Guide tab summarising the method with links to the sources. Progress is stored in the browser only.
- `#/kosa` (Vocabulary 500): flashcards for the 500 most frequent QAC lemmas (77.6% of all words), ranked live; Leitner spaced repetition (1/2/4/8/16 days), new cards per day, coverage of the Quran's words by the words you know; each card shows the root and a short example verse with translation; searchable list of all 500.
- `#/rasa` (Verses for how you feel): 12 moods, each with a verse of the day (changes daily, "another verse") and its full list; 29 Quranic duas with occasions and search. Verse text and translations are live; a note and a helpline are shown.
- Data: `data/curated/vocab500.json` (own glosses), `data/curated/moods.json` (verse references and labels), `data/curated/mushaf_index.json` (first verse and text lines per page, juz starts; derived from Layout B).

### Phase 8 — Balai Cerap / Observatory (#9)
- `#/cerap` with four views:
  - **Tinjauan (Overview):** live totals (114 · 6,236 · 77,429 words · 325,386 letters · 4,763 lemmas · 1,651 roots · 1,958 lemmas used once · Allah 2,699 · 86 Makki / 28 Madani) and a revelation-order skyline (Madani verses average 18.5 words against 10.3 for Makki).
  - **Kamus Hidup (Living Dictionary):** lemmas ranked by frequency (optionally only words with a root), rare gems (hapax), search in Malay/English/Arabic, and a 114-cell heatmap per lemma linking into Tanya.
  - **Peta Bintang (Star Map):** arc maps for prophets named in the same verse, mentions around any name (default Allah), bridges (lemmas in exactly two surahs) in mushaf and revelation order. Every link is compared with chance: co-mentions with an independence baseline and a Bonferroni-corrected Poisson test; bridges with a configuration-model expectation.
  - **Hutan Akar (Root Forest):** a radial tree for any of 1,651 roots (presets, typed or random), branches sized by count, each linking into Tanya.
- Findings: 22 of 103 prophet/name pairs co-occur far above chance (families and lists of prophets); Allah is named with Musa less than expected and with Isa more; neighbouring surahs share rare vocabulary 1.35× chance in mushaf order and 2× in revelation order (with a circularity caution).
- Data: `data/curated/revelation_order.json` (Tanzil, Egyptian standard edition) and `data/curated/names.json` (39 named figures; Ṣāliḥ and Dhul-Kifl pinned to their verses).

### Phase 7 — Ayat & Sains / Signs & Science, Pengimbas / Scanner (#8)
- `data/curated/signs.json`: 45 signs (the 44 cards of dailymuslim.org/quran-miracles plus aṭ-Ṭāriq 86:1–3), written in our own words: the modern claim, the classical reading and a label (14 descriptive, 27 interpretive, 4 disputed). Each links to its source and to quran.com.
- `#/signs` and `#/signs/<id>`: filters by field and label; the verse text (verbatim Tanzil) with the key root highlighted, the Malay/English translation, and live root statistics with links into Tanya.
- `#/scan`: distance between any two words in letters (24 recipes: position × small letters × spaces × Basmala), words and verses; the number hunter (pairs exactly N apart in a surah or the whole Quran, next to the 20 neighbouring numbers); the ratio checker (surah numbers, verse counts or word counts within a tolerance, with a random-target baseline).
- Claims: `web-sirius-861` (not reproduced: 860, range 854–1,144; 27 other pairs in surah 53 are 861 apart), `web-sirius-radius` (91/53 is 0.35% from 1.711; 27 surah pairs as close, 77/45 closer) and `web-tariq-root` (root ط ر ق confirmed, meaning explained). New source `WEB` with a per-claim URL; new checks `word_distance` and `word_root`; new chance tests `distance_hits` and `ratio_hits`. `math-golden-ratio` now has its baseline: among surah numbers alone, 89/55 is as close to φ as the claimed 114/70.449.
- Tests: the hunter's binary search against brute force for every unit and position, Sirius anchors, ratio baseline, every sign's root found in its passage.

### Phase 6 — Teroka / Discover (#7)
- `#/discover` with five modules, each next to a baseline and a plain-language verdict: word pairs under 12 recipes vs all comparable lemma pairs; verse-ending rhyme vs shuffled order (with a 114-surah strip); ring structure vs 200 seeded shuffles per surah, summarised across surahs; adjacent-surah vocabulary similarity, controlled for size; Muqaṭṭaʿāt letter shares and ranks.
- Findings on the pinned data: pairs balance about as often as random pairs; rhyme is well above baseline (a known stylistic feature); ring hits match chance; neighbour similarity is mostly size with a modest remainder; opening letters are close to chance overall (ق in 50 and ن in 68 stand out).
- Tests: pair table vs recipe engine, deterministic ring test, and guards that keep each verdict text true for the data.

### Phase 5 — Tanya / Ask (#6)
- `data/curated/ask_dictionary.json`: 233 everyday Malay/English keywords → exact QAC lemmas in 15 themes, reviewed by the project owner; usage notes where everyday Malay differs from the Quranic sense (e.g. fitnah). QAC citation forms are kept (e.g. عَقَلُ, أَحْبَبْ); "al-akhirah" is counted under آخِر as QAC lemmatises it.
- `#/ask`: search in Malay, English or Arabic (marks optional; Arabic matches any corpus lemma by letters or root), theme browser, lemma/whole-root choice, recipe toggles, animated count, surah barcode, root family, evidence list and a validated permalink.
- The Permalink component is shared by Claim Detail and Ask.
- Tests: dictionary lemmas and roots against the corpus, search and permalink validation; Playwright "sabar" → 15 → root 103 → no pronouns 68 → permalink.

### Phase 4 — Tawafuq Map (#5)
- One closed-book geometry for four alignment types: vertical, facing (1|2), back-to-back on the same leaf (2|3) and a needle through up to 6 pages; shared by the build (`scripts/tawafuq-stats.mjs`) and the browser (`apps/web/src/tawafuq/align.ts`), with matching tests.
- Build-time statistics for 21 words (`data/curated/tawafuq_words.json`): observed alignment vs. a seeded random-word baseline (200 trials, 95% range) at 2% and 4% tolerance, plus per-page density; cached by input hash (`tawafuq_map.json`).
- `#/tawafuq` map hub: Atlas of all 604 pages, Pages viewer for any spread (alignment lines, cross-page rings, TWF presets), 3D needle stack (Three.js, lazy-loaded), and Statistics with an all-words matrix and a multiple-comparison summary.
- Finding (Layout B): most comparisons are within the random range; the few above it include the control word قال, consistent with what chance and text structure would produce. TWF's claim concerns the Hayrat mushaf and still needs Hayrat layout data; `twf-allah-alignment` is now "Needs external check".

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

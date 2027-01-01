# Penjelajah Corak Al-Quran — Quran Pattern Explorer
## Specification v1

## 1. Mission
An interactive, transparent and visually striking web app that lets ordinary people:

1. **Visualise** numerical and structural claims about the Quran.
2. **Verify** each claim themselves, using explicit counting rules ("Resipi Kiraan").
3. **Explore** Tawafuq (visual alignment) as a map of the mushaf.
4. **Ask** new counting questions, computed from the dataset.
5. **Discover** candidate patterns, always shown next to a chance baseline.

Core principle: **show your work.** Every number links to its recipe and to every occurrence (surah:ayah:word). This applies whether a result confirms a claim or not.

## 2. Locked decisions
| Topic | Decision |
|---|---|
| Audience | Malay first (Bahasa Melayu default); English and Arabic secondary; Arabic uses full RTL |
| Licence | Non-commercial only |
| Runtime AI | None. GitHub Copilot builds the app; the deployed app computes everything deterministically |
| "Ask" feature | Guided query builder plus a MS/EN/AR keyword → lemma dictionary |
| Verdict tone | Honest and neutral: "not reproduced" and "overstated precision" are shown openly |
| Tawafuq layout | Start with the Madani 15-line, 604-page layout, labelled **"Layout B"**. Hayrat layout pursued separately |
| v1 scope | Phases 0–3, plus a static Tawafuq teaser (3 curated page spreads) |
| Hosting | Cloudflare Pages (static). No server needed for v1 |

## 3. Source documents
| ID | Document |
|---|---|
| `ART` | The article supplied by the project owner (number 19, word balances, Surah 112, Golden Age mathematicians) |
| `MATH` | Al-Faqih (2024), *The Divine Blueprint…*, JQSR 5(1) 80–103 — `math quran.pdf` |
| `TWF` | Hussain (2023), *Tawafuq (Miraculous Visual Alignments) in the Quran*, Al-Afkar 6(4) 735–752 — `alignment quran tawaquf.pdf` |
| `WEB` | Web articles; each claim carries its own `url` (Phase 7: miracles-of-quran.com on Sirius, questionsonislam.com on aṭ-Ṭāriq) |

Rules:
- Do not cite external studies from memory. Claims that need outside facts are tagged **[NEEDS EXTERNAL CHECK]**.
- Missing information is shown as **"Tidak dinyatakan dalam sumber"** (Not stated in source).

## 4. Data (validated by `spike/`)
| Table | Source | Notes |
|---|---|---|
| `word_segment` | `mustafa0x/quran-morphology` (QAC v0.4 fork) | 130,030 segments → 77,429 words, 6,236 ayahs, 114 surahs. Root, lemma, POS, number, prefix/suffix segments |
| `layout_word` | `quran/quran.com-images` SQL + per-page QCF fonts | Page, line and order for 604 pages; x-centre computed from glyph advance widths |
| `translation_ms` / `translation_en` | Candidate: `misraj-ai/quranhub` (Non-Commercial) or other | [NEEDS EXTERNAL CHECK] for licence and attribution |

Build pipeline: Python scripts → static JSON/SQLite in `data/build/` → loaded in the browser (sql.js or DuckDB-WASM).

Integrity: store a SHA-256 checksum for every source file. CI fails if any text file changes. The Quran text is never edited or normalised in storage; any normalisation happens only at query time and is declared in the recipe.

## 5. Recipe engine ("Resipi Kiraan")
Implemented in `apps/web/src/engine/` (`Recipe` in `types.ts`):
```jsonc
{
  "unit": "lemma | root | stem | surface", // lemma matches exactly (vowels distinguish lemmas); stem/surface ignore marks
  "target": "يَوْم",
  "pos": "any",                    // or e.g. ["N"]
  "number": ["S"],                 // "any" | S | D | P (unmarked nouns are singular)
  "gender": "any",                 // or ["F"], e.g. الآخرة = lemma آخِر, feminine
  "allowPrefixes": "any",          // or allowed QAC prefix tags: [] none, ["DET"] article only
  "allowSuffixPronouns": false,    // attached pronouns (QAC PRON)
  "includeCompounds": false,       // e.g. يومئذ (QAC suffix T)
  "includeBasmala11": true,
  "surahs": [1, 114]
}
```
Output: `count` and `occurrences[] {ref, form, included, reasons[]}`; every excluded candidate carries reason codes (`number`, `prefix`, `suffix_pronoun`, `compound`, `basmala_1_1`, …).

Claims (`data/claims.json`) combine typed checks (count, corpus totals, global verse, prime, divisibility, safe arithmetic, range, Basmala occurrences, Surah symmetry, letter position, per-surah letters, G and ℏ formulas recomputed from data, matching significant figures) with optional recipe **variants**.

Spike evidence for the yawm claim: recipes give **233 – 445**. The recipe "singular, any prefix, no attached suffix" gives exactly **365**.

## 6. Verdicts and flags
| Verdict (MS) | EN | Icon |
|---|---|---|
| Disahkan | Reproduced | ✅ |
| Bergantung pada kaedah kiraan | Recipe-dependent | ⚙️ |
| Tidak dapat disahkan | Not reproduced | ❌ |
| Sumber bercanggah | Source conflict | 📄 |
| Perlu semakan luar | Needs external check | 🔍 |
| Akan diuji dalam Fasa 4 | Pending (Phase 4) | ⏳ |

Verdict rules: all checks pass and no variant differs → Disahkan; checks pass but a variant gives a different result, or only a variant passes → Bergantung pada kaedah kiraan; nothing passes → Tidak dapat disahkan. Source conflicts, outside facts and pending items are declared with a written reason. "Ketepatan dilebih-lebihkan" is added automatically when matching significant figures fall short of the claimed digits.

Flags: Ketepatan dilebih-lebihkan (Overstated precision) · Kesilapan label (Labelling error) · Kesilapan taip data (Data typo) · Pilihan bebas (Free parameter).

Tone: write "Kiraan ini tidak menghasilkan 365 menggunakan resipi yang dinyatakan". Never write "Dakwaan ini salah".

## 7. Chance Meter ("Meter Kebarangkalian")
| Claim type | Baseline |
|---|---|
| Divisible by *n* | 1/n, plus 1 − (1 − 1/n)^k when *k* attempts are plausible |
| Word-pair balance | Share of a control set of antonym/related pairs that also balance |
| Formula / constant | Sensitivity to ±1 changes in each input; count of free parameters |
| Tawafuq alignment | Observed rate vs. randomly sampled words on the same pages (200+ trials, 95% band) |

## 8. Seed claims (v1)
| # | Claim | Src | Expected verdict / flag |
|---|---|---|---|
| 1 | 114 "verses" = 19×6 | ART | Kesilapan label (114 is the chapter count) |
| 2 | 6,346 verses = 19×334 | ART | Sumber bercanggah (MATH: 6,236) |
| 3 | "Allah" = 2,698 = 19×142 | ART | ⚙️ Recipe-dependent: lemma count 2,699; 2,698 excluding Basmala 1:1 |
| 4 | "Allah" = 2,806 | TWF | 📄 Source conflict; no recipe found that reproduces it |
| 5 | Basmala = 4 words / 19 letters | ART, MATH | ✅ |
| 6 | Surah 9 → 27 = 19 surahs | ART | ⚙️ 18 exclusive / 19 inclusive |
| 7 | 27 + 30 = 57 = 19×3 | ART | ✅ arithmetic |
| 8 | Discovered in 1974 | ART | 📄 MATH cites Khalifa 1973/1981 |
| 9 | Singular yawm = 365 | ART | ⚙️ 365 with "no attached suffix" recipe |
| 10 | shahr = 12, ayyam = 30, word pairs (life/death 145, dunya/akhirah 115, angels/devils 88, …) | ART | To be computed in Phase 2 |
| 11 | Surah 112: 7 + يلد + 7 words, 22 / 22 letters | ART | ✅ with consonant-skeleton recipe |
| 12 | lam is the 23rd letter | ART | ⚙️ hijā'ī order; 12th in Abjad |
| 13 | 23 chromosome pairs | ART | 🔍 [NEEDS EXTERNAL CHECK] |
| 14 | 114 / 70.44911244 ≈ φ | MATH | ✅ arithmetic; depends on the stated QC inputs |
| 15 | Global verse 3854 = 37:66 | MATH | ✅ |
| 16 | Σ verse numbers = 333,667, prime | MATH | ✅ |
| 17 | Letters per verse × 7 ≈ 365.248 | MATH | ✅ arithmetic; Kesilapan label ("words per verse" in conclusion) |
| 18 | G to "16 digits" | MATH | ✅ arithmetic; Ketepatan dilebih-lebihkan (≈6 significant figures) |
| 19 | ℏ to "38 digits" | MATH | Ketepatan dilebih-lebihkan (≈4–5 significant figures) |
| 20 | c = 299.792458 m/µs | MATH | Pilihan bebas (unit choice) |
| 21 | Table 4 row "89" | MATH | Kesilapan taip data (likely 99) |
| 22 | Tawafuq of "Allah" | TWF | Phase 4. Spike: Layout B is within chance; Hayrat layout not yet tested |

## 9. Screens
**v1 (Phases 0–3)**
- Home scroll story with three entry points: Sahkan (Verify), Peta (Map), Tanya (Ask).
- Laluan Pembelajaran (Learning Path), 3 steps with a Skip button and the Penjelajah badge:
  1. What is a claim? (Basmala, 19 letters, tap to count)
  2. The recipe changes the answer (yawm demo)
  3. Why chance matters (divisible-by-19 simulator)
- Claims Wall with filters for source, verdict, flag and category.
- Claim Detail: recipe toggles, animated counter, 114-segment Surah Barcode, evidence list with highlighted Arabic, shareable permalink that encodes the recipe.
- Balance Scale for word pairs.
- Surah 112 Symmetry Ribbon with a hijā'ī/Abjad toggle.
- Ayat al-Kursi ring diagram (curated segmentation JSON).
- Formula Lab with sliders and a Sensitivity View.
- Golden Age timeline; outside facts tagged [NEEDS EXTERNAL CHECK].
- **Tawafuq teaser**: 3 curated Layout B spreads with glowing alignment lines and an honest caption.

**Later**
- Phase 4 (done): Tawafuq Map — Atlas heatmap, Pages viewer, 3D needle stack, Statistics with random baselines and a multiple-comparison summary. See `docs/issues/05-phase4-tawafuq-map.md`.
- Phase 5 (done): Tanya (Ask) — keyword dictionary (Malay/English → QAC lemma), Arabic lemma/root search, theme browser, recipe toggles, evidence and permalink. Saving as a community claim is deferred (needs a backend). See `docs/issues/06-phase5-ask.md`.
- Phase 6 (done): Teroka (Discover) — word pairs under 12 recipes, verse-ending rhyme map, ring detector, adjacent-surah similarity (size-controlled), Muqaṭṭaʿāt letter frequencies; each with a baseline. Prophet-name alignment deferred. See `docs/issues/07-phase6-discover.md`.
- Phase 7 (done): Ayat & Sains (Signs & Science) — 45 verses often linked to science (the 44 Daily Muslim cards plus aṭ-Ṭāriq), in our own words, with the classical reading and an honest label (descriptive / interpretive / disputed); verse text and root statistics are live. Pengimbas Jarak (Distance Scanner) — letters, words and verses between any two words under 24 letter recipes, a number hunter (how many other pairs give the same number) and a ratio checker for surah numbers, verse counts and word counts. Three WEB claims added. See `docs/issues/08-phase7-signs-scanner.md`.
- Phase 8 (done): Balai Cerap (Observatory) — overview totals and revelation skyline, living dictionary (frequency, rare gems, heatmap), star map (prophets, mentions, bridges, chronology; each link against a chance baseline) and root forest. See `docs/issues/09-phase8-observatory.md`.
- Phase 9 (done): Hafazan (daily sabaq / sabqi / manzil plan and a practice counter), Kosa Kata 500 (spaced-repetition flashcards for the most frequent lemmas) and Ayat Ikut Rasa (verses by mood, verse of the day, Quranic duas). Progress is kept in the browser only. See `docs/issues/10-phase9-hafazan-kosa-rasa.md`.

## 10. Tech stack
- React + Vite + TypeScript, Tailwind CSS; charts are hand-written SVG (D3 not needed so far); Three.js or CSS 3D (Phase 4).
- The engine runs directly over JSON in the browser (no SQL engine needed so far); `scripts/copy-data.mjs` serves `data/build` from `public/data`.
- i18next; locales `ms` (default), `en`, `ar` (RTL).
- Vitest and Playwright for tests; Lighthouse accessibility ≥ 90.
- Cloudflare Pages, deployed from GitHub Actions.

## 11. Design system
- Colours: navy `#0B1026`, gold `#E8B04B`, teal `#2EC4B6`, rose `#FF6B8B`, parchment `#F6F1E7`.
- Dark "observatory" mode by default; light "manuscript" mode.
- Subtle geometric Islamic-pattern backgrounds; smooth motion; respects reduced-motion settings.
- Mobile-first (360 px), WCAG AA contrast.
- Arabic fonts: QCF page fonts for the mushaf view; a Uthmani text font for evidence lists ([NEEDS EXTERNAL CHECK] for licences).

## 12. Output format for every phase
1. Plan: files, decisions, open questions — before writing code.
2. Implementation.
3. Test report: what ran, results, known limitations.
4. Update `CHANGELOG.md` and `DATA_SOURCES.md`.

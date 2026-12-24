# Feasibility Spike Report — Quran Pattern Explorer

Scripts in this folder (`morph.py`, `yawm.py`, `layout.py`, `tawafuq.py`, `checks.py`) reproduce every number below.

To reproduce (Python 3, no packages needed; `gh` CLI must be authenticated):

```
python spike/fetch_data.py   # downloads into spike/data (git-ignored)
python spike/yawm.py
python spike/checks.py
python spike/layout.py       # writes spike/data/layout_words.json
python spike/tawafuq.py
```

## Data sources tested
| Dataset | Source | Notes |
|---|---|---|
| Word morphology (77,429 words, 6,236 ayahs, 114 surahs) | `mustafa0x/quran-morphology` (fork of Quranic Arabic Corpus v0.4) | QAC is GPL [NEEDS EXTERNAL CHECK for data-license terms] |
| Madani 15-line layout, 604 pages (page/line/order per glyph) | `quran/quran.com-images` `sql/02-database.sql` | Code GPL; fonts belong to King Fahd Complex [NEEDS EXTERNAL CHECK] |
| x-coordinates per word | Computed from glyph advance widths in the per-page QCF fonts (`res/fonts`) | No browser needed; pure-Python TTF reader |
| quranhub | `misraj-ai/quranhub` | Non-Commercial License; candidate for translations only |

## Results
| Claim | Source | Result | Verdict |
|---|---|---|---|
| Singular *yawm* = 365 | Article | Singular يوم, any prefix (و/ف/ب/ل/ال), **no attached suffix** (excludes يومئذ ×70 and pronoun forms ×10) → **365**. Other reasonable recipes: 233 – 445 | Recipe-dependent (reproducible with stated recipe) |
| "Allah" = 2,698 | Article | Lemma اللَّه = 2,699; excluding Basmala 1:1 → **2,698** | Recipe-dependent |
| "Allah" = 2,806 | Tawafuq PDF | Not reproduced by any recipe tried; recipe not stated in source | Source conflict |
| Global verse 3854 = 37:66 | Math PDF | **37:66** (6236/φ = 3854.06) | Reproduced |
| Σ verse numbers = 333,667, prime | Math PDF | **333,667**, prime | Reproduced |
| ln(2²⁹·3⁵⁷·7²⁸) = 137.2076528 | Math PDF | 137.20765286 | Reproduced |
| Surah 112: 15 words, 7 + يلد + 7, letters 22 / 22 | Article | Reproduced (letters = consonant skeleton, ٱ counted as ا) | Reproduced with recipe |

## Tawafuq test (Layout B = Madani 15-line, NOT the Hayrat layout)
2,699 "Allah" tokens. "Aligned" = another Allah on the same page, different line, horizontal centre within *tol* of line width. Baseline = same number of random words per page, 200 trials.

| Test | tol | Observed | Random baseline (95%) |
|---|---|---|---|
| Same-page vertical | 0.02 | 0.235 | 0.221 [0.197, 0.243] |
| Same-page vertical | 0.04 | 0.373 | 0.382 [0.361, 0.405] |
| Same-page vertical | 0.06 | 0.487 | 0.499 [0.478, 0.521] |
| Facing-page mirror | 0.04 | 0.033 | 0.033 [0.024, 0.043] |

**Reading:** in Layout B, Allah alignment is within chance. This is consistent with the Tawafuq PDF's own statement that alignment appears only in Tawafuq (Hayrat) mushafs. Testing the PDF's actual claim requires the Hayrat layout (digitised page/line/x data) — Not stated in source whether such data exists.
Limitations: word centres only; back-to-back (same leaf) and through-page stacking not yet tested; tolerance choice is a free parameter (shown as a slider in the app).

## Implications for the build
1. The recipe engine + Chance Meter design is validated with real data.
2. Tawafuq Map should launch with Layout B + baseline, and a "Hayrat layout needed" call-out; pursue Hayrat data in parallel.
3. Ship pre-built static JSON (words ≈ 6 MB raw, layout ≈ 77k rows) and query in-browser.

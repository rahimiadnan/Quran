# Phase 2 — Recipe engine and claim registry

## Tasks
- TypeScript recipe engine (schema in `docs/SPEC.md` §5) running in the browser over `data/build/`.
  - Returns `count`, `occurrences[]` and `excluded[]` with a reason for each token.
- `data/claims.json` seeded with the 22 claims in `docs/SPEC.md` §8. Each claim has: id, quote, source, category, recipe, expected value, verdict, flags.
- Chance Meter module (`docs/SPEC.md` §7): divisibility, word-pair balance (with a control set of pairs), formula sensitivity.
- Compute the remaining word-count claims (shahr, ayyam, the word pairs) and record each result honestly.
- Tawafuq claims are listed but marked "Akan diuji dalam Fasa 4".

## Acceptance criteria
- Unit tests for every recipe toggle.
- Regression tests that match `spike/`:
  - Singular yawm: 445 (all forms), 375 (excluding يومئذ), **365** (no attached suffix), 233 (bare).
  - Lemma "Allah": 2,699; 2,698 excluding Basmala 1:1.
- Every claim produces a verdict and a complete evidence list.

# Phase 5 — Tanya (Ask)

## Tasks
- Keyword dictionary `data/curated/ask_dictionary.json`: everyday Malay/English words mapped to exact QAC lemmas in 15 themes, reviewed by the project owner. Lemmas are spelled exactly as QAC spells them; some keywords deliberately map to several lemmas (e.g. takut: خَشِيَ and خَوْف) and the UI lists each with its gloss. Usage notes for words whose everyday Malay meaning differs (fitnah, rahim, akhirat under آخِر, kursi, din).
- `#/ask`: search box (Malay, English or Arabic; case, accents and vowel marks ignored; Arabic matches any corpus lemma by letters or by root), theme browser, result with lemma/root choice, the same recipe toggles as Claim Detail, animated count, 114-surah barcode, root family, evidence list and a permalink (`?l=<lemma>&u=root&r=<recipe>`, validated on load).
- Home "Tanya" card and the main navigation link are enabled.

## Acceptance criteria
- Every dictionary lemma occurs in the corpus with the recorded root (unit test).
- Search, Arabic matching and permalink validation are unit-tested.
- Playwright: search "sabar" → 15; whole root family → 103; without attached pronouns → 68; the permalink reproduces 68 in a fresh page; invalid permalink values are ignored; no horizontal scroll at 360 px.

## Not in this phase
- Saving a question as a community claim (needs a backend and moderation; out of scope for a static, non-commercial site).

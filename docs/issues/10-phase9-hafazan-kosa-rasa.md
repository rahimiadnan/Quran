# Phase 9 — Hafazan, Kosa Kata 500, Ayat Ikut Rasa

## Tasks
### Hafazan (Memorise) — `#/hafazan?v=today|practice|plan|guide`
- Daily triple dose: **sabaq** (next lesson), **sabqi** (last N lessons, default 7), **manzil / dor** (all older lessons, one slice per day so everything is revised once per cycle, default 7 days).
- Lessons of about N lines (default 5) in the Madani 15-line mushaf, estimated as page text lines × the verse's share of the page's words. A lesson never splits a verse or crosses a surah; a short tail joins the previous lesson.
- Start order: Juz 30 first (An-Nas → An-Naba', then Juz 29, then from Al-Fatihah) or mushaf order. Completion estimate at N study days a week.
- Practice (`r=s:a-b`): repetition patterns 10-5-3, 20-20, 5-3-1 — look (full text + translation), recall (first-letter hints or hidden words; tap a word to reveal), link (recite from the first verse). Tap counter advances steps.
- Guide: the loop, a fixed repetition pattern, visual and tajwid anchors (one mushaf, page shown), starting order, consistency; links to MuslimMatters, IIUM, howtomemorisethequran.com and Yaqeen.
- Progress, settings and pattern are saved in `localStorage` only.

### Kosa Kata 500 (Vocabulary) — `#/kosa?v=learn|list`
- The 500 most frequent lemmas, ranked live from QAC (cover 77.6% of all words), with short Malay/English glosses written by the project.
- Flashcards: Arabic → meaning, root, count and a short example verse with the word highlighted and translated. Leitner boxes 1–5 (next review after 1/2/4/8/16 days); 5/10/20 new cards a day; a forgotten card returns at the end of the session.
- Progress: words known (box ≥ 3) and the share of the Quran's words they cover. Searchable list of all 500 with status.

### Ayat Ikut Rasa (Verses for how you feel) — `#/rasa?m=<mood>|doa`
- 12 moods (sad, anxious, happy, grateful, angry, guilty, afraid, lonely, struggling, lost, unwell, grieving), 6–8 verses each. Verse of the day per mood (same all day, cycles through the list), "another verse", and the full list.
- 29 Quranic duas with the occasion (parents, knowledge, illness, distress, children, gratitude …), searchable.
- Verse text and translations are live; a note says this is for reflection, not a fatwa, with a helpline.

## Acceptance criteria
- Unit tests: page/juz lookup (juz starts at pages 1, 22 … 582); lessons cover all 6,236 verses once in both orders; session blocks and full manzil rotation; practice step order; vocabulary equals the live top-500; Leitner schedule and queue order; example verses contain the word; every mood and dua reference is a real verse; verse of the day is stable and cycles.
- Playwright: Hafazan first lesson 114:1-6 → practice 114:1 to the end → finish the day (0 → 1, button disabled); Kosa first card مِن → "daripada"; Rasa mood → another verse; 29 duas, "ibu bapa" → 3; no horizontal scroll at 360 px.

## Needs review
- Glosses in `vocab500.json` and the verse choices in `moods.json` should be checked by a teacher.

"""Build data/build/*.json from the pinned sources in data/raw (run scripts/fetch_data.py first).

Outputs are deterministic: same inputs always produce byte-identical files.
"""
import collections
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qdata.text import skeleton_letters  # noqa: E402
from qdata.ttf import Font  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'data', 'raw')
BUILD = os.path.join(ROOT, 'data', 'build')
BASMALA_WORDS = 4
NUM_GENDER = re.compile(r'^([123])?([MF])?([SDP])?$')


def write_json(name, obj):
    os.makedirs(BUILD, exist_ok=True)
    with open(os.path.join(BUILD, name), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')


# ---------------------------------------------------------------- Tanzil text + metadata

def build_surahs_and_ayahs():
    chapters = json.load(open(os.path.join(RAW, 'tanzil', 'chapters.json'), encoding='utf-8'))['chapters']
    surahs = [dict(id=c['id'], name_ar=c['name'], name_translit=c['transliteration'], name_en=c['translation'],
                   type=c['type'], ayah_count=c['total_verses']) for c in chapters]
    text = json.load(open(os.path.join(RAW, 'tanzil', 'uthmani.json'), encoding='utf-8'))
    rows = []
    for s in sorted(text, key=int):
        for v in text[s]:
            # Tanzil prefixes verse 1 of surahs 2-114 (except 9) with the unnumbered Basmala; the text is kept verbatim.
            prefixed = v['verse'] == 1 and v['chapter'] not in (1, 9)
            rows.append([v['chapter'], v['verse'], BASMALA_WORDS if prefixed else 0, v['text']])
    return surahs, rows


# ---------------------------------------------------------------- QAC morphology

def parse_features(tags):
    lemma = root = number = gender = None
    for t in tags:
        if t.startswith('LEM:'):
            lemma = t[4:]
        elif t.startswith('ROOT:'):
            root = t[5:]
        else:
            m = NUM_GENDER.match(t)
            if m and (m.group(2) or m.group(3)):
                gender = gender or m.group(2)
                number = number or m.group(3)
    return lemma, root, number, gender


def build_words():
    words = collections.OrderedDict()
    for line in open(os.path.join(RAW, 'morphology', 'quran-morphology.txt'), encoding='utf-8'):
        p = line.rstrip('\n').split('\t')
        if len(p) < 4:
            continue
        s, a, w, _ = map(int, p[0].split(':'))
        words.setdefault((s, a, w), []).append((p[1], p[2], p[3]))
    word_rows, seg_rows = [], []
    for i, ((s, a, w), segs) in enumerate(words.items()):
        stem_i = next((k for k, seg in enumerate(segs) if 'PREF' not in seg[2].split('|')), 0)
        form, pos, tags = segs[stem_i]
        lemma, root, number, gender = parse_features(tags.split('|'))
        if number is None and pos == 'N':
            number = 'S'  # QAC marks only dual/plural explicitly on many nouns; unmarked nouns are singular.
        prefix_tags = [seg[2].split('|')[0] for seg in segs[:stem_i]]
        suffixes = [seg[0] for seg in segs[stem_i + 1:]]
        suffix_tags = [seg[2].split('|')[0] for seg in segs[stem_i + 1:]]
        word_rows.append([s, a, w, ''.join(seg[0] for seg in segs), pos, lemma, root, number, gender,
                          prefix_tags, form, suffixes, suffix_tags])
        for seg in segs:
            seg_rows.append([i, seg[0], seg[1], seg[2]])
    return word_rows, seg_rows


# ---------------------------------------------------------------- Layout B (quran.com-images)

def sql_rows(sql, table):
    rows = []
    for m in re.finditer(r'INSERT INTO `%s` VALUES (.*?);\n' % table, sql):
        for t in re.finditer(r"\((.*?)\)(?:,|$)", m.group(1)):
            rows.append([None if v == 'NULL' else v.strip("'") for v in re.split(r",(?=(?:[^']*'[^']*')*[^']*$)", t.group(1))])
    return rows


def build_layout(word_rows):
    sql = open(os.path.join(RAW, 'layout', '02-database.sql'), encoding='utf-8').read()
    glyph = {int(r[0]): (r[1], int(r[2])) for r in sql_rows(sql, 'glyph')}
    glyph_word = {int(r[1]): (int(r[3]), int(r[4]), int(r[5])) for r in sql_rows(sql, 'word')}
    lines = collections.defaultdict(list)
    for r in sql_rows(sql, 'glyph_page_line'):
        lines[(int(r[2]), int(r[3]))].append((int(r[4]), int(r[1]), r[5]))

    # Map layout glyph-word positions to QAC word numbers. A QAC word whose form contains a space
    # (e.g. 37:130 إِلْ يَاسِينَ) is drawn as several glyph-words.
    spans = collections.defaultdict(list)
    for s, a, w, form, *_ in word_rows:
        for part in range(form.count(' ') + 1):
            spans[(s, a)].append((w, part + 1))

    fonts = {}
    out, line_types = [], []
    for (page, line) in sorted(lines):
        items = sorted(lines[(page, line)])
        kinds = {k for _, _, k in items}
        if 'ayah' not in kinds:
            line_types.append([page, line, sorted(kinds)[0]])
            continue
        x, placed = 0, []
        for _, gid, _ in items:
            fname, code = glyph[gid]
            font = fonts.get(fname) or fonts.setdefault(fname, Font(os.path.join(RAW, 'layout', 'fonts', fname)))
            adv = font.advance(code)
            placed.append((gid, x, adv))
            x += adv
        for gid, x0, adv in placed:
            if gid not in glyph_word:
                continue
            s, a, pos = glyph_word[gid]
            w, part = spans[(s, a)][pos - 1]
            # x is measured from the right edge of the line (RTL), normalised by the line's total advance width.
            out.append([page, line, pos, round((x0 + adv / 2) / x, 4), round(adv / x, 4), s, a, w, part])
    return out, line_types


def build_translations():
    ms = json.load(open(os.path.join(RAW, 'translations', 'ms-basmeih.json'), encoding='utf-8'))['quran']
    en = json.load(open(os.path.join(RAW, 'translations', 'en-saheeh.json'), encoding='utf-8'))
    catalogue = json.load(open(os.path.join(RAW, 'translations', 'quranenc-catalogue.json'), encoding='utf-8'))['translations']
    en_meta = next(t for t in catalogue if t['key'] == 'english_saheeh')
    ms_out = dict(
        language='ms', edition='ms-basmeih', translator='Abdullah Muhammad Basmeih', source='tanzil.net (via fawazahmed0/quran-api)',
        columns=['surah', 'ayah', 'text'], rows=[[v['chapter'], v['verse'], v['text']] for v in ms])
    en_out = dict(
        language='en', edition='english_saheeh', translator=en_meta['title'], version=en_meta['version'],
        source='QuranEnc.com (via risan/quran-json)', note='Text and footnotes are verbatim from QuranEnc.',
        columns=['surah', 'ayah', 'text', 'footnotes'],
        rows=[[v['chapter'], v['verse'], v['text'], v.get('footnotes') or None]
              for s in sorted(en, key=int) for v in en[s]])
    return ms_out, en_out


def main():
    surahs, ayahs = build_surahs_and_ayahs()
    words, segments = build_words()
    layout, line_types = build_layout(words)
    translation_ms, translation_en = build_translations()
    write_json('translation_ms.json', translation_ms)
    write_json('translation_en.json', translation_en)
    write_json('surah.json', surahs)
    write_json('ayah.json', dict(columns=['surah', 'ayah', 'basmala_prefix_words', 'text'], rows=ayahs))
    write_json('word.json', dict(columns=['surah', 'ayah', 'word', 'form', 'pos', 'lemma', 'root', 'number', 'gender',
                                          'prefix_tags', 'stem', 'suffixes', 'suffix_tags'], rows=words))
    write_json('segment.json', dict(columns=['word_index', 'form', 'pos', 'tags'], rows=segments))
    write_json('layout_b.json', dict(
        layout='B', description='Madani 15-line, 604 pages (quran.com-images). Page numbers may differ from the Hayrat mushaf.',
        x_note='x and width are fractions of the line width measured from the right edge, from QCF glyph advance widths.',
        columns=['page', 'line', 'glyph_word', 'x', 'width', 'surah', 'ayah', 'word', 'part'], rows=layout,
        other_lines=dict(columns=['page', 'line', 'type'], rows=line_types)))
    tanzil_tokens = sum(len(r[3].split(' ')) for r in ayahs)
    write_json('manifest.json', dict(
        sources=[{k: s[k] for k in ('id', 'repo', 'ref', 'path', 'sha256')}
                 for s in json.load(open(os.path.join(ROOT, 'data', 'sources.json'), encoding='utf-8'))['sources']],
        counts=dict(surahs=len(surahs), ayahs=len(ayahs), qac_words=len(words), segments=len(segments),
                    layout_glyph_words=len(layout), layout_pages=len({r[0] for r in layout}),
                    tanzil_tokens=tanzil_tokens,
                    tanzil_tokens_without_unnumbered_basmala=tanzil_tokens - sum(r[2] for r in ayahs),
                    basmala_1_1_letters=len(skeleton_letters(ayahs[0][3]))),
        word_boundary_notes=[
            'Tanzil prefixes verse 1 of surahs 2-114 except 9 with the unnumbered Basmala (4 words).',
            'QAC writes بعدما as one word where Tanzil writes بعد ما (2:181, 8:6, 13:37).',
            'Tanzil and Layout B split إل ياسين (37:130) into two words; QAC treats it as one.',
        ]))
    print(json.dumps(json.load(open(os.path.join(BUILD, 'manifest.json'), encoding='utf-8'))['counts']))


if __name__ == '__main__':
    main()

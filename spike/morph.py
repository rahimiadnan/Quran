import collections, os, json
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')

def load():
    words = collections.OrderedDict()
    for line in open(os.path.join(D, 'quran-morphology.txt'), encoding='utf-8'):
        p = line.rstrip('\n').split('\t')
        if len(p) < 4:
            continue
        s, a, w, seg = map(int, p[0].split(':'))
        words.setdefault((s, a, w), []).append(dict(seg=seg, form=p[1], pos=p[2], tags=p[3].split('|')))
    return words

def lemma(seg):
    return next((t[4:] for t in seg['tags'] if t.startswith('LEM:')), None)

def number(seg):
    for t in seg['tags']:
        if t in ('P', 'MP', 'FP', '3MP', '3FP', '2MP', '2FP', '1P'):
            return 'plural'
        if t in ('D', 'MD', 'FD', '3MD', '3FD', '2D', '2MD', '2FD'):
            return 'dual'
    return 'singular'

def lemma_hits(words, lem):
    out = []
    for k, segs in words.items():
        idx = [i for i, s in enumerate(segs) if lemma(s) == lem and s['pos'] != 'P']
        if not idx:
            continue
        i = idx[0]; st = segs[i]
        pre = segs[:i]; suf = segs[i + 1:]
        out.append(dict(
            ref='%d:%d:%d' % k, form=''.join(s['form'] for s in segs),
            number=number(st),
            det=any('DET' in s['tags'] for s in pre),
            other_prefix=any('DET' not in s['tags'] for s in pre),
            suffix=bool(suf), suffix_forms=[s['form'] for s in suf]))
    return out

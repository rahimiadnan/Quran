import json, os, random, collections
from morph import load, lemma
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
W = load()
L = json.load(open(os.path.join(D, 'layout_words.json')))
pos = {(x['s'], x['a'], x['w']): x for x in L}

import re
def strip(t):
    return re.sub('[\u064B-\u065F\u0670\u06D6-\u06ED]', '', t or '')

def tokens_with_lemma(lem):
    lem = strip(lem)
    return [k for k, segs in W.items() if any(strip(lemma(s)) == lem and s['pos'] != 'P' for s in segs)]

ALLAH = 'اللَّه'
allah = tokens_with_lemma(ALLAH)
print('Allah lemma tokens (any prefix/suffix):', len(allah))
missing = [k for k in allah if k not in pos]
print('missing from layout join:', len(missing))

def aligned_fraction(points, tol):
    """points: list of (page,line,x). fraction of points with another point on same page, different line, |dx|<tol"""
    bypage = collections.defaultdict(list)
    for p in points: bypage[p[0]].append(p)
    hit = 0
    for pg, ps in bypage.items():
        for p in ps:
            if any(q is not p and q[1] != p[1] and abs(q[2] - p[2]) < tol for q in ps): hit += 1
    return hit / len(points)

def facing_fraction(points, tol):
    """mirror alignment across a spread (1,2),(3,4)...: same line, x mirrored about spine."""
    s = collections.defaultdict(list)
    for p in points: s[(p[0] + 1) // 2].append(p)
    hit = 0
    for sp, ps in s.items():
        for p in ps:
            if any(q[0] != p[0] and q[1] == p[1] and abs((1 - q[2]) - p[2]) < tol for q in ps): hit += 1
    return hit / len(points)

pts = [(pos[k]['page'], pos[k]['line'], pos[k]['x']) for k in allah if k in pos]
bypage_words = collections.defaultdict(list)
for x in L:
    if x['lt'] == 'ayah': bypage_words[x['page']].append((x['page'], x['line'], x['x']))
cnt = collections.Counter(p[0] for p in pts)

def baseline(tol, fn, n=200, seed=1):
    rnd = random.Random(seed); vals = []
    for _ in range(n):
        sample = []
        for pg, k in cnt.items(): sample += rnd.sample(bypage_words[pg], k)
        vals.append(fn(sample, tol))
    vals.sort(); m = sum(vals) / n
    return m, vals[int(.025 * n)], vals[int(.975 * n)]

report = {}
for tol in (0.02, 0.04, 0.06):
    for name, fn in (('same-page vertical', aligned_fraction), ('facing-page mirror', facing_fraction)):
        obs = fn(pts, tol); m, lo, hi = baseline(tol, fn)
        print(f'{name:20s} tol={tol:.2f}  observed={obs:.3f}  random-baseline mean={m:.3f} 95%=[{lo:.3f},{hi:.3f}]')
        report[f'{name}|{tol}'] = dict(observed=obs, baseline_mean=m, lo=lo, hi=hi)

# Other control words for comparison
for lem, label in (('قالَ', 'qaala (said)'), ('رَبّ', 'rabb (Lord)'), ('أَرْض', 'ard (earth)')):
    ks = [k for k in tokens_with_lemma(lem) if k in pos]
    if not ks: print('no tokens for', label); continue
    p2 = [(pos[k]['page'], pos[k]['line'], pos[k]['x']) for k in ks]
    print(f'control {label:15s} n={len(p2):5d} same-page vertical tol=.04 -> {aligned_fraction(p2, .04):.3f}')
json.dump(report, open(os.path.join(D, 'tawafuq_report.json'), 'w'), indent=1)

import collections, math, re
from morph import load, lemma
W = load()
ay = collections.OrderedDict()
for (s, a, w) in W: ay.setdefault((s, a), 0)
keys = list(ay)
counts = collections.Counter(s for s, a in keys)
print('global verse 3854 ->', '%d:%d' % keys[3853], '| 3853 ->', '%d:%d' % keys[3852], '| 3855 ->', '%d:%d' % keys[3854])
print('sum over surahs of (1+..+n) =', sum(n * (n + 1) // 2 for n in counts.values()))
print('6236/1.6180339887 =', 6236 / 1.6180339887)
strip = lambda t: re.sub('[\u064B-\u065F\u0670\u06D6-\u06ED]', '', t or '')
al = [k for k, segs in W.items() if any(strip(lemma(s)) == strip('اللَّه') and s['pos'] != 'P' for s in segs)]
print('Allah tokens', len(al), '| excluding 1:1 basmala', len([k for k in al if k[:2] != (1, 1)]))
allahumma = [k for k, segs in W.items() if any('للهم' in strip(s['form']) for s in segs)]
print('Allahumma tokens', len(allahumma))
print('is 333667 prime', all(333667 % p for p in range(2, int(333667 ** .5) + 1)))
print('ln(2^29*3^57*7^28)=', 29 * math.log(2) + 57 * math.log(3) + 28 * math.log(7))
# Surah 112
w112 = [''.join(s['form'] for s in segs) for k, segs in W.items() if k[0] == 112]
print('112 words', len(w112), 'middle', w112[7])
letters = lambda t: len(strip(t).replace('ٱ', 'ا'))
print('letters first7', sum(map(letters, w112[:7])), 'last7', sum(map(letters, w112[8:])))

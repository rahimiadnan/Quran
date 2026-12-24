import collections
from morph import load, lemma_hits

W = load()
print('words', len(W))
YAWM = 'يَوْم'
h = lemma_hits(W, YAWM)
print('all yawm-lemma tokens', len(h))
print('by number', collections.Counter(x['number'] for x in h))
print('suffix forms', collections.Counter(tuple(x['suffix_forms']) for x in h).most_common(10))
S = [x for x in h if x['number'] == 'singular']
idh = [x for x in S if any('ذ' in f for f in x['suffix_forms'])]
recipes = {
    'A singular, all forms (prefix+suffix+yawma-idhin)': S,
    'B singular, exclude yawma-idhin': [x for x in S if x not in idh],
    'C singular, exclude yawma-idhin & non-article prefixes (wa/fa/bi/li)': [x for x in S if x not in idh and not x['other_prefix']],
    'D singular, bare (no prefix, no article, no suffix)': [x for x in S if not x['other_prefix'] and not x['det'] and not x['suffix']],
    'E singular, no prefixes except article, no suffix': [x for x in S if not x['other_prefix'] and not x['suffix']],
    'F singular incl. article, any prefix, exclude only suffix pronouns (keep idhin)': [x for x in S if not x['suffix'] or x in idh],
}
for k, v in recipes.items():
    print(f'{len(v):4d}  {k}')
print('yawma-idhin count', len(idh))
print('forms top', collections.Counter(x['form'] for x in S).most_common(25))

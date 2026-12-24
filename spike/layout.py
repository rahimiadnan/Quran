import os, re, struct, collections, json
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')

def sql_rows(table):
    s = open(os.path.join(D, 'images-database.sql'), encoding='utf-8').read()
    rows = []
    for m in re.finditer(r'INSERT INTO `%s` VALUES (.*?);\n' % table, s):
        for t in re.finditer(r"\((.*?)\)(?:,|$)", m.group(1)):
            rows.append([None if v == 'NULL' else v.strip("'") for v in re.split(r",(?=(?:[^']*'[^']*')*[^']*$)", t.group(1))])
    return rows

class Font:
    def __init__(self, path):
        b = open(path, 'rb').read(); self.b = b
        n = struct.unpack('>H', b[4:6])[0]
        self.t = {b[12+16*i:16+16*i].decode('latin1'): struct.unpack('>II', b[20+16*i:28+16*i]) for i in range(n)}
        hh = self.t['hhea'][0]; nh = struct.unpack('>H', b[hh+34:hh+36])[0]
        hm = self.t['hmtx'][0]
        self.adv = [struct.unpack('>H', b[hm+4*i:hm+4*i+2])[0] for i in range(nh)]
        self.cmap = self._cmap()
    def _cmap(self):
        b = self.b; c = self.t['cmap'][0]; n = struct.unpack('>H', b[c+2:c+4])[0]; out = {}
        for i in range(n):
            pid, eid, off = struct.unpack('>HHI', b[c+4+8*i:c+12+8*i]); o = c + off
            fmt = struct.unpack('>H', b[o:o+2])[0]
            if fmt == 4:
                sc = struct.unpack('>H', b[o+6:o+8])[0] // 2
                ends = struct.unpack('>%dH' % sc, b[o+14:o+14+2*sc]); p = o + 16 + 2*sc
                starts = struct.unpack('>%dH' % sc, b[p:p+2*sc]); p += 2*sc
                deltas = struct.unpack('>%dh' % sc, b[p:p+2*sc]); p += 2*sc; ro = p
                ranges = struct.unpack('>%dH' % sc, b[p:p+2*sc])
                for k in range(sc):
                    for ch in range(starts[k], ends[k] + 1):
                        if ch == 0xFFFF: continue
                        if ranges[k] == 0: g = (ch + deltas[k]) & 0xFFFF
                        else:
                            a = ro + 2*k + ranges[k] + 2*(ch - starts[k])
                            g = struct.unpack('>H', b[a:a+2])[0]
                            if g: g = (g + deltas[k]) & 0xFFFF
                        out.setdefault(ch, g)
        return out
    def width(self, ch):
        g = self.cmap.get(ch, 0)
        return self.adv[min(g, len(self.adv) - 1)]

def build():
    glyph = {int(r[0]): (r[1], int(r[2]), int(r[3]), r[4] and int(r[4])) for r in sql_rows('glyph')}
    gpl = sql_rows('glyph_page_line')
    words = {int(r[1]): (int(r[3]), int(r[4]), int(r[5])) for r in sql_rows('word')}  # glyph_id -> sura,ayah,pos
    fonts = {}
    lines = collections.defaultdict(list)
    for r in gpl:
        gid, page, line, pos = int(r[1]), int(r[2]), int(r[3]), int(r[4])
        lines[(page, line)].append((pos, gid, r[5]))
    out = []
    for (page, line), gl in lines.items():
        gl.sort(); xs = 0.0; items = []
        for pos, gid, lt in gl:
            fname, code, _, gtype = glyph[gid]
            f = fonts.get(fname) or fonts.setdefault(fname, Font(os.path.join(D, 'fonts', fname)))
            w = f.width(code); items.append((gid, xs, w, gtype, lt)); xs += w
        for gid, x0, w, gtype, lt in items:
            if gid in words:
                s, a, p = words[gid]
                # RTL: x measured from right edge, normalized 0..1 by line width
                out.append(dict(page=page, line=line, s=s, a=a, w=p, x=round((x0 + w / 2) / xs, 4), wn=round(w / xs, 4), lt=lt))
    return out

if __name__ == '__main__':
    L = build()
    json.dump(L, open(os.path.join(D, 'layout_words.json'), 'w'))
    print('layout words', len(L), 'pages', len({x['page'] for x in L}))
    print([x for x in L if x['page'] == 1][:8])

"""Minimal TrueType reader: horizontal advance width per character code (cmap format 4 + hmtx)."""
import struct


class Font:
    def __init__(self, path):
        with open(path, 'rb') as f:
            b = f.read()
        self._b = b
        n = struct.unpack('>H', b[4:6])[0]
        self._tables = {b[12 + 16 * i:16 + 16 * i].decode('latin1'): struct.unpack('>II', b[20 + 16 * i:28 + 16 * i])
                        for i in range(n)}
        hhea = self._tables['hhea'][0]
        n_metrics = struct.unpack('>H', b[hhea + 34:hhea + 36])[0]
        hmtx = self._tables['hmtx'][0]
        self._advance = [struct.unpack('>H', b[hmtx + 4 * i:hmtx + 4 * i + 2])[0] for i in range(n_metrics)]
        self._cmap = self._read_cmap()

    def _read_cmap(self):
        b = self._b
        c = self._tables['cmap'][0]
        out = {}
        for i in range(struct.unpack('>H', b[c + 2:c + 4])[0]):
            _, _, off = struct.unpack('>HHI', b[c + 4 + 8 * i:c + 12 + 8 * i])
            o = c + off
            if struct.unpack('>H', b[o:o + 2])[0] != 4:
                continue
            seg = struct.unpack('>H', b[o + 6:o + 8])[0] // 2
            ends = struct.unpack('>%dH' % seg, b[o + 14:o + 14 + 2 * seg])
            p = o + 16 + 2 * seg
            starts = struct.unpack('>%dH' % seg, b[p:p + 2 * seg])
            p += 2 * seg
            deltas = struct.unpack('>%dh' % seg, b[p:p + 2 * seg])
            p += 2 * seg
            range_base = p
            ranges = struct.unpack('>%dH' % seg, b[p:p + 2 * seg])
            for k in range(seg):
                for ch in range(starts[k], ends[k] + 1):
                    if ch == 0xFFFF:
                        continue
                    if ranges[k] == 0:
                        g = (ch + deltas[k]) & 0xFFFF
                    else:
                        a = range_base + 2 * k + ranges[k] + 2 * (ch - starts[k])
                        g = struct.unpack('>H', b[a:a + 2])[0]
                        if g:
                            g = (g + deltas[k]) & 0xFFFF
                    out.setdefault(ch, g)
        return out

    def advance(self, code):
        g = self._cmap.get(code, 0)
        return self._advance[min(g, len(self._advance) - 1)]

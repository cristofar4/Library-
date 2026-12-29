"""Cuts Google Sans Flex (SIL OFL 1.1) down to the two files this site needs, and writes the
outlines of the giant word at eight widths so its letters can stretch in WebGL.
usage: python3 tools/fonts.py path/to/google-sans-flex-latin-full-normal.woff2"""
import sys, json, copy, io
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
src, out = sys.argv[1], 'public/fonts/'
U = [*range(0x20, 0x7F), 0xA0, 0xA3, 0xA9, 0xB0, 0xB7, 0xD7, 0xE9, 0xFC, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2019, 0x2190, 0x2192, 0xBD]
def cut(limits, name):
    b = io.BytesIO(); g = instancer.instantiateVariableFont(TTFont(src), limits); g.flavor = None; g.save(b); b.seek(0); f = TTFont(b)
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'tnum', 'liga']; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=U); s.subset(f); f.flavor = 'woff2'; f.save(out + name); return f
cut({'opsz': 144, 'slnt': 0, 'ROND': 100, 'wght': (500, 700, 1000)}, 'head.woff2')
cut({'opsz': 20, 'slnt': 0, 'ROND': 0, 'wdth': 100, 'wght': (400, 400, 700)}, 'text.woff2')
word, widths, data = 'PAWSOME', [25, 40, 60, 80, 100, 116, 133, 151], {}
base = instancer.instantiateVariableFont(TTFont(src), {'opsz': 144, 'slnt': 0, 'ROND': 100, 'wght': 1000})
for w in widths:
    f = instancer.instantiateVariableFont(copy.deepcopy(base), {'wdth': w}); gs, cm = f.getGlyphSet(), f.getBestCmap()
    for c in word:
        p = DecomposingRecordingPen(gs); gs[cm[ord(c)]].draw(p); pts, cmds = [], ''
        for op, a in p.value:
            if op == 'moveTo': cmds += 'M'; pts += [*a[0]]
            elif op == 'lineTo': cmds += 'L'; pts += [*a[0]]
            elif op == 'qCurveTo':
                # expand implied on-curve points so every width has the same shape of data
                off, end = list(a[:-1]), a[-1]
                for i, q in enumerate(off):
                    e = end if i == len(off) - 1 else ((q[0] + off[i + 1][0]) / 2, (q[1] + off[i + 1][1]) / 2)
                    cmds += 'Q'; pts += [*q, *e]
            elif op == 'curveTo': cmds += 'C'; pts += [v for q in a for v in q]
            elif op == 'closePath': cmds += 'Z'
        d = data.setdefault(c, {'d': cmds, 'a': [], 'p': []}); assert d['d'] == cmds, (c, w)
        d['a'].append(gs[cm[ord(c)]].width); d['p'].append([round(v) for v in pts])
f = TTFont(src); json.dump({'upm': f['head'].unitsPerEm, 'cap': f['OS/2'].sCapHeight, 'w': widths, 'g': data}, open('src/data/word.json', 'w'), separators=(',', ':'))
print('cap', f['OS/2'].sCapHeight, 'upm', f['head'].unitsPerEm, {c: d['a'] for c, d in data.items()})

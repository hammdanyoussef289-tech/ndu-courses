# usage: python3 tools/fonts/almohanad-marks.py <original.woff2> assets/fonts/almohanad-regular.woff2
# Run it on the original font only (Al-Mohanad 1.003, as first added in commit 0d8c7b1: git show 0d8c7b1:assets/fonts/almohanad-regular.woff2 > orig.woff2).
# Needs: pip install fonttools brotli
# Gives AlMohanad real mark positioning, so harakat sit just above (or below) each letter on every system.
# The font has no 'mark'/'mkmk' features: Chrome guesses the places (HarfBuzz fallback); Safari on iPhone may not.
# Anchors are taken from each glyph's outline: centred over the letter, a small gap above its top (below its bottom).
# Also: marks get a zero advance width, and the very wide Arabic comma (0.45 em) is narrowed to about Tajawal's.
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools.otlLib import builder as otl
from fontTools.ttLib.tables import otTables as ot

src, dst = sys.argv[1], sys.argv[2]
f = TTFont(src, recalcTimestamp=False)
gs = f.getGlyphSet(); glyf = f['glyf']; hmtx = f['hmtx']
gmap = f.getReverseGlyphMap()
def bounds(g):
    bp = BoundsPen(gs); gs[g].draw(bp); return bp.bounds
cd = f['GDEF'].table.GlyphClassDef.classDefs
MARKS = sorted([g for g, c in cd.items() if c == 3], key=gmap.get)
BELOW = {'uni064D', 'uni0650'}           # kasratan, kasra
LIGS = sorted([g for g, c in cd.items() if c == 2], key=gmap.get)
GAP, GAP2 = 60, 50                        # font units (2048 per em): letter top → mark, mark → stacked mark
A = lambda x, y: otl.buildAnchor(int(round(x)), int(round(y)))

# 1. marks: anchor at the middle of their bottom edge (above marks) or top edge (below marks); zero advance
marks = {}
for m in MARKS:
    x0, y0, x1, y1 = bounds(m)
    below = m in BELOW
    marks[m] = (1 if below else 0, A((x0 + x1) / 2, y1 if below else y0))
    hmtx[m] = (0, hmtx[m][1])

# 2. bases: every other glyph with an outline
bases = {}
for g in f.getGlyphOrder():
    if g in cd and cd[g] in (2, 3): continue
    b = bounds(g)
    if not b: continue
    x0, y0, x1, y1 = b
    cx = (x0 + x1) / 2
    bases[g] = {0: A(cx, y1 + GAP), 1: A(cx, min(y0, 0) - GAP)}

# 3. ligatures (lam-alef and lillah): one top and bottom anchor per component, over the highest point of each part.
# Lam-alef: component 1 is the lam (right part), component 2 the alef (left part).
comp_count = {}
gsub = f['GSUB'].table
for l in gsub.LookupList.Lookup:
    if l.LookupType != 4: continue
    for st in l.SubTable:
        for first, ligs in st.ligatures.items():
            for lg in ligs: comp_count[lg.LigGlyph] = 1 + len(lg.Component)
def pts(g):
    gl = glyf[g]
    if gl.isComposite():
        c, _, _ = gl.getCoordinates(glyf)  # resolves components
        return list(c)
    return list(gl.coordinates)
ligs = {}
for g in LIGS:
    n = comp_count.get(g, 1)
    x0, y0, x1, y1 = bounds(g)
    P = pts(g)
    comps = []
    for k in range(n):
        # component k spans a slice of the width, from the right (first component in reading order)
        hi = x1 - (x1 - x0) * k / n; lo = x1 - (x1 - x0) * (k + 1) / n
        sl = [p for p in P if lo <= p[0] <= hi] or P
        top = max(sl, key=lambda p: p[1])
        comps.append({0: A(top[0], top[1] + GAP), 1: A((lo + hi) / 2, min(y0, 0) - GAP)})
    ligs[g] = comps

# 4. stacked marks (shadda then a vowel): the vowel sits above the shadda; a kasra stays under the letter
m2 = {}
for m in MARKS:
    x0, y0, x1, y1 = bounds(m)
    m2[m] = [A((x0 + x1) / 2, y1 + GAP2) if m not in BELOW else None, None]

base_st = [otl.buildMarkBasePosSubtable(marks, bases, gmap)]
lig_st = [otl.buildMarkLigPosSubtable(marks, ligs, gmap)]
mm = ot.MarkMarkPos(); mm.Format = 1
mm.Mark1Coverage = otl.buildCoverage(MARKS, gmap)
mm.Mark2Coverage = otl.buildCoverage(MARKS, gmap)
mm.ClassCount = 2
mm.Mark1Array = otl.buildMarkArray(marks, gmap)
arr = ot.Mark2Array(); arr.Mark2Record = [otl.buildMark2Record(m2[g]) for g in mm.Mark2Coverage.glyphs]; arr.Mark2Count = len(arr.Mark2Record)
mm.Mark2Array = arr

gpos = f['GPOS'].table
LL = gpos.LookupList
def lookup(t, sts, flag=0):
    lk = ot.Lookup(); lk.LookupType = t; lk.LookupFlag = flag; lk.SubTable = sts; lk.SubTableCount = len(sts)
    LL.Lookup.append(lk); LL.LookupCount = len(LL.Lookup); return LL.LookupCount - 1
i_base = lookup(4, base_st); i_lig = lookup(5, lig_st); i_mm = lookup(6, [mm])

# features, kept in tag order, and the scripts that use them
FL = gpos.FeatureList
old = [(fr.FeatureTag, fr.Feature) for fr in FL.FeatureRecord]
def feat(tag, idx):
    fe = ot.Feature(); fe.FeatureParams = None; fe.LookupListIndex = idx; fe.LookupCount = len(idx); return (tag, fe)
allf = old + [feat('mark', [i_base, i_lig]), feat('mkmk', [i_mm])]
order = sorted(range(len(allf)), key=lambda i: allf[i][0])
newpos = {old_i: new_i for new_i, old_i in enumerate(order)}
FL.FeatureRecord = []
for i in order:
    fr = ot.FeatureRecord(); fr.FeatureTag, fr.Feature = allf[i]; FL.FeatureRecord.append(fr)
FL.FeatureCount = len(FL.FeatureRecord)
for sr in gpos.ScriptList.ScriptRecord:
    for ls in [sr.Script.DefaultLangSys] + [r.LangSys for r in sr.Script.LangSysRecord]:
        if ls: ls.FeatureIndex = sorted(newpos[i] for i in ls.FeatureIndex); ls.FeatureCount = len(ls.FeatureIndex)
mark_i, mkmk_i = newpos[len(old)], newpos[len(old) + 1]
def script(tag):
    sr = ot.ScriptRecord(); sr.ScriptTag = tag; sr.Script = ot.Script()
    ls = ot.LangSys(); ls.LookupOrder = None; ls.ReqFeatureIndex = 0xFFFF; ls.FeatureIndex = [mark_i, mkmk_i]; ls.FeatureCount = 2
    sr.Script.DefaultLangSys = ls; sr.Script.LangSysRecord = []; sr.Script.LangSysCount = 0
    return sr
recs = [r for r in gpos.ScriptList.ScriptRecord if r.ScriptTag not in ('arab', 'DFLT')] + [script('arab'), script('DFLT')]
gpos.ScriptList.ScriptRecord = sorted(recs, key=lambda r: r.ScriptTag); gpos.ScriptList.ScriptCount = len(recs)

# 5. the Arabic comma: about 0.12 em on each side instead of 0.17 em, as wide as Tajawal's (0.22 em)
c = f.getBestCmap()[0x060C]
x0, y0, x1, y1 = bounds(c)
side = 150
dx = side - x0
glyf[c].coordinates.translate((dx, 0)); glyf[c].recalcBounds(glyf)
hmtx[c] = (int(x1 - x0 + 2 * side), side)

f.flavor = 'woff2'
f.save(dst)
print('marks', len(marks), 'bases', len(bases), 'ligatures', {g: len(v) for g, v in ligs.items()}, 'lookups', i_base, i_lig, i_mm)

"""Build the local Material Symbols subset from the installed font and JSX icon names."""
import re, pathlib
from fontTools.ttLib import TTFont
from fontTools import subset
f=TTFont("node_modules/material-symbols/material-symbols-rounded.woff2")
source=' '.join(p.read_text() for p in pathlib.Path("src").glob("*.jsx"))
names=set(re.findall(r'["\x27]([a-z0-9_]+)["\x27]',source))
cm=f.getBestCmap()
for lookup in f['GSUB'].table.LookupList.Lookup:
 for sub in lookup.SubTable:
  s=getattr(sub,'ExtSubTable',sub)
  if hasattr(s,'ligatures'):
   for first,ls in list(s.ligatures.items()):
    s.ligatures[first]=[l for l in ls if any([first]+l.Component==[cm.get(ord(c)) for c in word] for word in names if len(word)==1+len(l.Component))]
    if not s.ligatures[first]:del s.ligatures[first]
ss=subset.Subsetter()
ss.populate(text="abcdefghijklmnopqrstuvwxyz_0123456789")
ss.subset(f)
f.flavor='woff2'
f.save('src/symbols.woff2')
print(len(f.getGlyphOrder()),'glyphs')

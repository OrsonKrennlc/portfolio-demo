"""Rebuild the shared text font after updating Roboto Flex (fonttools + brotli)."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

here = Path(__file__).resolve().parent
source = here.parent / "pocket-pack/node_modules/@fontsource-variable/roboto-flex/files"
font = TTFont(source / "roboto-flex-latin-full-normal.woff2")
# Keep optical sizing, font weight and the small width variations used in headings.
axes = {a.axisTag: a.defaultValue for a in font["fvar"].axes if a.axisTag not in ("opsz", "wght", "wdth")}
axes["wdth"] = (100, 106)
instantiateVariableFont(font, axes, inplace=True)
font.save(here / "flex.woff2")

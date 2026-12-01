#!/usr/bin/env python3
"""Inline everything into one self-contained file (cmli-quiz-single.html) so it can be
AirDropped / emailed / saved to a phone and opened with no hosting at all."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "style.css").read_text(encoding="utf-8")
html = html.replace('<link rel="stylesheet" href="style.css">', "<style>\n" + css + "\n</style>")
html = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?', "", html)
def inline(m):
    src = m.group(1)
    return "<script>\n" + (root / src).read_text(encoding="utf-8") + "\n</script>"
html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
(root / "cmli-quiz-single.html").write_text(html, encoding="utf-8")
print("wrote cmli-quiz-single.html", len(html) // 1024, "KB")

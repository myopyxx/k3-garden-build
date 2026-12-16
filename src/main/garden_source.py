"""Inline the garden for both lint and standalone builds, preserving SVG IDs."""
from pathlib import Path


def read_source():
    here = Path(__file__).resolve().parent
    html = (here / "diana.src.html").read_text(encoding="utf-8")
    for name in ("far.svg", "mid.svg", "near.svg", "garden.js", "garden.css", "duet.css", "duet.js",
                 "salon.css", "salon.js", "goblets.js", "letters.js",
                 "crossing.js", "keepsakes.css", "postcard-art.js", "keepsakes.js", "desktop.css", "desktop.js", "transfer.js", "transfer-ui.js"):
        marker = f"<!--garden:{name}-->" if name.endswith(".svg") else f"/*garden:{name}*/"
        if html.count(marker) != 1:
            raise ValueError(f"Expected one {marker}")
        html = html.replace(marker, (here / name).read_text(encoding="utf-8").rstrip())
    return html

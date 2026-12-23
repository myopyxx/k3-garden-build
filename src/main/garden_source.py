"""Inline the garden for both lint and standalone builds, preserving SVG IDs."""
from pathlib import Path


def read_source():
    here = Path(__file__).resolve().parent
    html = (here / "diana.src.html").read_text(encoding="utf-8")
    levels = "\n".join(p.read_text(encoding="utf-8").rstrip() for p in sorted((here / "levels").glob("*.js")))
    if html.count("/*garden:levels*/") != 1:
        raise ValueError("Expected one /*garden:levels*/")
    html = html.replace("/*garden:levels*/", levels)
    for name in ("far.svg", "mid.svg", "near.svg", "garden.js", "garden.css", "home.js", "home.css", "bubbles.js", "bubbles.css", "duet.css", "duet.js",
                 "crossing.js", "keepsakes.css", "postcard-art.js", "keepsakes.js", "album.css", "album.js", "desktop.css", "desktop.js", "transfer.js", "transfer-ui.js"):
        marker = f"<!--garden:{name}-->" if name.endswith(".svg") else f"/*garden:{name}*/"
        if html.count(marker) != 1:
            raise ValueError(f"Expected one {marker}")
        html = html.replace(marker, (here / name).read_text(encoding="utf-8").rstrip())
    return html

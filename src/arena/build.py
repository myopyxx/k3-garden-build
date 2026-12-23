# Собирает «Ночную арену»: склеивает части кода и вставляет их в оболочку.
# Запуск: python3 src/arena/build.py            -> arena/index.html
#         python3 src/arena/build.py путь.html  -> в указанный файл, сайт не трогает
import base64, pathlib, shutil, subprocess, sys, tempfile
here = pathlib.Path(__file__).resolve().parent
def find_esbuild():
    root = here.parent.parent
    for name in ("esbuild.cmd", "esbuild"):
        p = root / "node_modules/.bin" / name
        if p.exists(): return str(p)
    return shutil.which("esbuild")
def minify_block(code, loader, esbuild):
    if not esbuild: return code
    r = subprocess.run([esbuild, f"--loader={loader}", "--minify"], input=code, capture_output=True, text=True, encoding="utf-8")
    return r.stdout if r.returncode == 0 and r.stdout else code
PARTS = ["core.js", "maps.js", "game.js", "modes.js", "render.js", "main.js"]   # порядок важен
shared = here.parent / "shared"
cats = [shared / "cat-plush.js", shared / "cat-canvas.js", shared / "audio.js"]
js = "\n".join(f.read_text(encoding="utf-8") for f in cats + [here / name for name in PARTS])
js += "\n" + (here.parent / "shared/frame-meter.js").read_text(encoding="utf-8")
with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f: f.write(js)
r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
pathlib.Path(f.name).unlink()
if r.returncode: print(r.stderr); sys.exit(1)
esbuild = find_esbuild()
if esbuild:
    js = minify_block(js, "js", esbuild)
shell = (here / "shell.html").read_text(encoding="utf-8"); assert shell.count("/*JS*/") == 1
if esbuild and "<style>" in shell and "</style>" in shell:
    cs, ce = shell.index("<style>") + 7, shell.index("</style>")
    shell = shell[:cs] + minify_block(shell[cs:ce], "css", esbuild) + shell[ce:]
html = shell.replace("/*JS*/", js)
gate = (here.parent / "shared/arena-art/gate.webp").read_bytes()
html = html.replace("/*ARENA_GATE*/", "data:image/webp;base64," + base64.b64encode(gate).decode("ascii"))
target = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here.parent.parent / "arena" / "index.html"
target.write_text(html, encoding="utf-8"); print("ok:", target, len(html.encode()), "bytes")

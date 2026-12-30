"""Build the static site and a self-contained offline game with Python 3."""
import base64
import hashlib
import mimetypes
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "dist"
OFFLINE = ROOT / "offline"
TRIAL = ("checkpoints", "runs", "focus", "harborSamples", "shoreJourney", "harborStarts", "entry")
STYLE = re.compile(r'<link href="([^"]+)" rel="stylesheet">')
SCRIPT = re.compile(r'<script src="([^"]+)"></script>')
URL = re.compile(r"""url\(['"]?([^'")]+)['"]?\)""")
IMAGE = re.compile(r"""(['"])((?:art|素材)/[\w/-]+\.(?:png|jpg|webp))\1""")


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def uri(path):
    mime = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
    data = base64.b64encode((ROOT / path).read_bytes()).decode("ascii")
    return f"data:{mime};base64,{data}"


def style(path, inline):
    def rewrite(match):
        file = Path(path).parent / match[1]
        return "url('" + (uri(file) if inline else file.as_posix()) + "')"

    css = URL.sub(rewrite, read(path))
    if path.startswith("art/font") and inline:
        css += "\n/*\n" + read("art/font/LICENSE").replace("*/", "* /") + "\n*/\n"
    return css


def inline_js(match):
    js = IMAGE.sub(lambda m: "'" + uri(m[2]) + "'", read(match[1]))
    assert "</script" not in js.lower()
    return "<script>\n" + js + "\n</script>"


def bundle(name, body, extension="js"):
    digest = hashlib.sha256(body.encode("utf-8")).hexdigest()[:12]
    filename = f"{name}-{digest}.{extension}"
    (SITE / filename).write_text(body, encoding="utf-8")
    return filename


def scripts(name, files):
    js = "\n;\n".join(read(f) for f in files)
    return '<script src="' + bundle(name, js) + '"></script>'


def build():
    SITE.mkdir(exist_ok=True)
    OFFLINE.mkdir(exist_ok=True)
    source = read("index.html")
    for folder in ("art", "素材"):
        shutil.copytree(ROOT / folder, SITE / folder, dirs_exist_ok=True)
    (SITE / ".nojekyll").touch()
    styles = STYLE.findall(source)
    files = SCRIPT.findall(source)
    assert files[-1] == "game.js"
    css = bundle("styles", "\n".join(style(p, False) for p in styles), "css")
    head = (f'<link rel="stylesheet" href="{css}">\n'
            '<link rel="preload" as="image" href="art/cover.png">')
    template = SCRIPT.sub("", STYLE.sub("", source)).replace("</head>", head + "\n</head>")
    core = scripts("core", files[:-1])
    trial = scripts("trial", [f"tests/{m}.js" for m in TRIAL])
    game = scripts("game", files[-1:])
    for file, tags in (("index.html", [core, game]), ("try.html", [core, trial, game])):
        page = template.replace("</body>", "\n".join(tags) + "\n</body>")
        if file == "try.html":
            page = page.replace("潮汐夜市 · Tidal Night Market", "潮汐夜市 · 分章试玩")
        (SITE / file).write_text(re.sub(r"\n{3,}", "\n", page), encoding="utf-8")

    standalone = source.replace('<html lang="zh-Hans">', '<html lang="zh-Hans" data-edition="offline">')
    standalone = STYLE.sub(lambda m: "<style>\n" + style(m[1], True) + "\n</style>", standalone)
    standalone = SCRIPT.sub(inline_js, standalone)
    assert '<script src=' not in standalone and not IMAGE.search(standalone)
    target = OFFLINE / "Tidal-Night-Market.html"
    target.write_text(standalone, encoding="utf-8")
    print("dist/index.html · dist/try.html ·", target.name, f"({target.stat().st_size / 2**20:.1f} MiB)")


if __name__ == "__main__":
    build()


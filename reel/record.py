"""Render original game footage from the same modules as the player's replay."""

from pathlib import Path
import os, sys, time, base64
from playwright.sync_api import sync_playwright
from sequence import film, shots

HERE = Path(__file__).resolve().parent
out = HERE / "frames"
out.mkdir(exist_ok=True)

begin = time.monotonic()


def log(*args):
    print(round(time.monotonic() - begin, 1), *args, flush=True)


with sync_playwright() as api:
    browser = api.chromium.launch(
        executable_path=os.getenv("CHROME"),
        args=[
            "--disable-accelerated-2d-canvas",
            "--disable-gpu-compositing",
            "--enable-unsafe-swiftshader",
            "--use-angle=swiftshader",
        ],
    )
    p = browser.new_page(viewport={"width": 1920, "height": 1080})
    p.on("pageerror", lambda e: log("error", str(e)[:500]))
    p.on("console", lambda e: log(e.type, e.text[:420]) if e.type == "error" else None)
    p.goto((HERE / "studio.html").as_uri())
    p.set_default_timeout(120000)

    def load(n):
        log("chapter", n, p.evaluate("n=>capture.init(n)", n))

    def draw(name, **opts):
        jpeg = p.evaluate("opts=>capture.snap(opts)", opts)
        (out / (name + ".jpg")).write_bytes(base64.b64decode(jpeg))

    def sample():
        load(1)
        for i in range(6):
            draw("start" + str(i), at=0.32 + i * 0.255, f=0.10 + i * 0.165)
            log(i)
        draw("light", at=1.9, step=1, f=0.38)
        load(11)
        draw("gap", at=2.4, step=3, f=0.41, film=False)
        load(13)
        draw("pair", at=1.4, step=0, f=0.48, film=True)
        load(1)
        draw("arch", at=2.86, scene="signal")
        draw("tea", at=3.93, scene="tea")
        log("sampled")

    if "sample" in sys.argv:
        sample()
    for seq in shots:
        name, chapter, length = seq
        if name not in sys.argv and "all" not in sys.argv:
            continue
        load(chapter)
        # Let previously visited stones settle before rolling.
        first = next(film(seq))
        if first.get("step", 0):
            p.evaluate(
                "opts=>{for(let j=0;j<4;j++)capture.snap({...opts,delta:.15,skip:true})}",
                first,
            )
        for i, opts in enumerate(film(seq)):
            draw(f"{name}-{i:03}", **opts)
            if i % 20 == 0:
                log(name, i)
        log(name, "done")
    if "all" in sys.argv or "title" in sys.argv:
        # Title artwork with the actual lettering and sun glyph from the game.
        p.goto((HERE.parent / "docs" / "index.html").as_uri())
        p.wait_for_selector("html[data-paint=ready]", state="attached")
        p.add_style_tag(
            content="#start, .sublinks, #boats, #prologue, #silk, nav, #watch3d {display:none!important} #logo{animation:none!important;} #logo .kicker{font-size:21px}"
        )
        p.evaluate("document.fonts.ready")
        (HERE / "work").mkdir(exist_ok=True)
        p.screenshot(path=HERE / "work" / "title.jpg", type="jpeg", quality=98)
    browser.close()

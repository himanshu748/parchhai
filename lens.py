"""Exercise the water-level camera with a real 3D frame and a controlled clock."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as api:
    b = api.chromium.launch(
        executable_path=os.getenv("CHROME"),
        args=[
            "--no-sandbox",
            "--disable-accelerated-2d-canvas",
            "--disable-gpu-compositing",
            "--enable-unsafe-swiftshader",
            "--use-angle=swiftshader",
        ],
    )
    p = b.new_page(viewport=dict(width=390, height=844))
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console", lambda m: errors.append(m.text[:300]) if m.type == "error" else None
    )
    p.add_init_script("""let queue=[],now=20
    Object.defineProperty(performance,'now',{value:()=>now})
    window.requestAnimationFrame=fn=>queue.push(fn)
    window.advance=(n,id='')=>{
        if(id)document.getElementById(id).click()
        while(n-->0){let q=queue;queue=[];now+=120;for(const cb of q)cb(now)}
    }""")
    p.goto(Path("docs/index.html").resolve().as_uri() + "#chapter=1")
    p.wait_for_selector(
        'html[data-artwork="keeper lantern prism sun tara"][data-paint=ready]', state="attached"
    )

    def shot(name):
        if os.getenv("PRINT_DIR"):
            p.screenshot(
                path=Path(os.environ["PRINT_DIR"]) / (name + ".jpg"), quality=92
            )

    p.evaluate("advance(2,'right')")
    shot("board")
    before = p.evaluate("JSON.stringify(localStorage)")
    p.evaluate("advance(2,'waterView')")
    assert p.get_attribute("#waterView", "aria-pressed") == "true"
    shot("orbit")
    p.mouse.move(195, 360)
    p.mouse.down()
    p.mouse.move(120, 400, steps=3)
    p.mouse.up()
    p.evaluate("advance(1)")
    shot("orbitTurn")
    assert p.evaluate("JSON.stringify(localStorage)") == before
    p.keyboard.press("Escape")
    p.evaluate("advance(1)")
    assert p.get_attribute("#waterView", "aria-pressed") == "false"
    p.set_viewport_size(dict(width=1280, height=720))
    p.keyboard.press("v")
    p.evaluate("advance(3)")
    shot("orbitWide")
    p.keyboard.press("Space")
    p.evaluate("advance(6)")
    shot("crossing")
    p.evaluate("advance(9)")
    assert p.get_attribute("#waterView", "aria-pressed") == "false"
    assert p.text_content("#count").startswith("1 / 1")
    p.evaluate("advance(2,'waterView');advance(19,'cross')")
    assert p.is_visible("#postcard") and "Gold" in p.text_content("#overline")
    assert not errors, errors
    print("Camera orbit, resize, two water-level crossings and gold passed.")

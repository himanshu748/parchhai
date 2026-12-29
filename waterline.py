"""Play a chapter, pause the moving camera and compare progress before and after."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROME"),
        args=[
            "--disable-accelerated-2d-canvas",
            "--disable-gpu-compositing",
            "--enable-unsafe-swiftshader",
            "--use-angle=swiftshader",
        ],
    )
    page = browser.new_page(
        viewport={"width": 800, "height": 450}, reduced_motion="no-preference"
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.set_default_timeout(60000)
    page.add_init_script("""let queue=[],now=20
    Object.defineProperty(performance,'now',{value:()=>now})
    window.requestAnimationFrame=fn=>queue.push(fn)
    window.advance=(n,id='')=>{
        if(id)document.getElementById(id).click()
        while(n-->0){let q=queue;queue=[];now+=120;for(const cb of q)cb(now)}
    }""")
    page.goto(Path("docs/index.html").resolve().as_uri() + "#chapter=1")
    page.wait_for_selector(
        'html[data-artwork="keeper lantern prism sun tara"][data-paint=ready]', state="attached"
    )
    page.evaluate("""()=>{advance(2,'right');advance(8,'cross');advance(13,'cross')}""")
    assert page.is_visible("#postcard") and "Gold" in page.text_content("#overline")
    saved = page.evaluate("JSON.stringify(localStorage)")
    page.evaluate("advance(6,'replay');advance(1,'freeze')")
    assert page.text_content("#take") == "1 / 2"
    assert page.text_content("#freeze") == "Resume"
    for w, h in [(800, 450), (360, 740)]:
        page.set_viewport_size(dict(width=w, height=h))
        page.evaluate("advance(18)")
        assert page.text_content("#take") == "1 / 2"
        if os.getenv("PRINT_DIR"):
            page.screenshot(path=Path(os.environ["PRINT_DIR"]) / f"walk-{w}.jpg")
    page.evaluate("advance(13,'freeze')")
    assert page.text_content("#take") == "2 / 2"
    page.evaluate("advance(28)")
    assert page.is_visible("#postcard") and page.is_hidden("#cinema")
    assert saved == page.evaluate("JSON.stringify(localStorage)")
    assert not errors, errors
    print(
        "Water-level replay paused and resumed, survived rotation and preserved the save."
    )
    browser.close()

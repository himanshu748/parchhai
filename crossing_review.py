"""Exercise direct entry with real input and a deterministic animation clock."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

file = Path("Parchhai.html").resolve().as_uri()
images = os.getenv("PRINT_DIR")
with sync_playwright() as api:
    for ink, reduced in [(False, False), (False, True), (True, False)]:
        args = ["--disable-webgl"] if ink else [
            "--enable-unsafe-swiftshader", "--use-angle=swiftshader",
            "--disable-gpu-compositing", "--disable-accelerated-2d-canvas",
        ]
        browser = api.chromium.launch(executable_path=os.getenv("CHROME"), args=args)
        page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True,
                                reduced_motion="reduce" if reduced else "no-preference")
        page.set_default_timeout(60000)
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.add_init_script("""let q=[],now=200
          Object.defineProperty(performance,'now',{value:()=>now})
          window.requestAnimationFrame=fn=>q.push(fn)
          window.advance=n=>{while(n-->0){
            const list=q;q=[];now+=120;for(const fn of list)fn(now)
          }}
          window.bank=()=>getComputedStyle(document.querySelector('#sky')).transform
          window.save=()=>JSON.stringify(localStorage)
        """)
        page.goto(file)
        page.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"][data-paint=ready]',state="attached")
        page.evaluate("document.fonts.ready")
        page.evaluate("advance(1)")
        page.tap("#audioState")
        assert page.get_attribute("#sound", "aria-pressed") == "true"
        page.tap("#sound")
        page.reload()
        page.wait_for_selector('html[data-artwork="keeper lantern prism sun tara"][data-paint=ready]',state="attached")
        page.tap("#start")
        page.wait_for_selector("#play")
        page.evaluate("advance(1)")
        assert page.is_hidden("#post") and page.is_enabled("#cross")
        assert page.is_hidden("#waterView") == ink
        assert page.get_attribute("#sound", "aria-pressed") == "false"
        assert page.evaluate("localStorage.getItem('parchhai.sound')") == "no"
        near = not reduced and not ink
        assert page.get_attribute("#waterView", "aria-pressed") == str(near).lower()
        assert "cost gold" in page.text_content("#guide")
        entry = page.evaluate("bank()")
        page.evaluate("advance(10)")
        assert (entry != page.evaluate("bank()")) == near
        if images and not near:
            page.screenshot(path=Path(images) / ("fallback.jpg" if ink else "reduced.jpg"))
        page.tap("#cross")
        page.evaluate("advance(13)")
        assert page.text_content("#count").startswith("1 / 1")
        assert page.is_enabled("#cross")
        if near:
            page.evaluate("advance(9)")
            saved = page.evaluate("save()")
            landing = page.evaluate("bank()")
            page.mouse.move(65, 370)
            page.mouse.down()
            page.mouse.move(298, 450, steps=5)
            page.mouse.up()
            page.evaluate("advance(2)")
            assert page.evaluate("bank()") != landing
            if images:
                page.screenshot(path=Path(images) / "diya-orbit.jpg",quality=95)
            page.keyboard.press("Escape")
            page.evaluate("advance(1)")
            assert page.evaluate("bank()") == "none"
            assert page.evaluate("save()") == saved
            page.tap("#waterView")
            page.evaluate("advance(10)")
        page.tap("#cross")
        page.evaluate("advance(13)")
        if near:
            assert page.get_attribute("#waterView", "aria-pressed") == "true"
            assert page.is_hidden("#dialog")
            if images:
                page.screenshot(path=Path(images) / "gate-beat.jpg", quality=95)
        page.evaluate("advance(8)")
        assert page.is_visible("#postcard") and "Gold" in page.text_content("#overline")
        assert not errors, errors
        print("First Light from title, opt-in, mute reload, landing, gold",
              "ink" if ink else "WebGL", "reduced" if reduced else "motion", flush=True)
        browser.close()
